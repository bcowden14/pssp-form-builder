import React, { useRef, useState } from 'react';
import {
  Copy,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Download,
  Upload,
  FileCheck2,
} from 'lucide-react';
import {
  checkPSSPExport,
  clonePSSPExport,
  type CloneResult,
  type ExportCheckReport,
} from '../utils/consultantTools';

export const CloneFormPanel: React.FC = () => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [agencyName, setAgencyName] = useState('');
  const [formName, setFormName] = useState('');
  const [clearMappings, setClearMappings] = useState(true);
  const [result, setResult] = useState<CloneResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleClone() {
    if (!sourceFile || !formName.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await clonePSSPExport(sourceFile, agencyName, formName, clearMappings);
      setResult(res);
    } catch (err: any) {
      setError(err?.message || 'Could not clone this export package.');
    } finally {
      setBusy(false);
    }
  }

  function downloadClone() {
    if (!result) return;
    const url = URL.createObjectURL(result.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = result.fileName;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#151515]">Clone for Another Agency</h2>
          <p className="text-sm text-slate-600">
            Re-brand an existing Pro Suite export for a new agency. Updates the form name, internal tag, Form Title default, and Custom Module list-screen IDs, and flags source-agency items that must be re-linked.
          </p>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept=".zip"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) {
              setSourceFile(f);
              setFormName(f.name.replace(/\.zip$/i, '').replace(/_/g, ' '));
              setResult(null);
            }
          }}
        />

        <div
          onClick={() => fileRef.current?.click()}
          className="border-2 border-dashed border-slate-300 hover:border-[#ED591F] rounded-xl p-6 text-center cursor-pointer transition"
        >
          <Upload className="w-6 h-6 text-[#ED591F] mx-auto mb-2" />
          <div className="text-sm font-medium text-[#333333]">
            {sourceFile ? `Selected: ${sourceFile.name}` : 'Select an existing PSSP .zip export'}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Target Agency Name (for zip filename)
            </label>
            <input
              type="text"
              value={agencyName}
              onChange={(e) => setAgencyName(e.target.value)}
              placeholder="e.g., Fillmore County SO"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              New Form / Module Name
            </label>
            <input
              type="text"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="e.g., VIN Inspection Form"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={clearMappings}
            onChange={(e) => setClearMappings(e.target.checked)}
            className="rounded border-slate-300"
          />
          Clear source-agency field mappings (recommended so source codes do not leak)
        </label>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-xs">
            {error}
          </div>
        )}

        <button
          onClick={handleClone}
          disabled={!sourceFile || !formName.trim() || busy}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#151515] hover:bg-[#333333] disabled:opacity-40 text-white text-sm font-medium rounded-lg"
        >
          <Copy className="w-4 h-4" />
          {busy ? 'Cloning...' : 'Prepare Cloned Package'}
        </button>
      </div>

      {result && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-emerald-700 font-semibold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              Ready to download: <span className="font-mono">{result.fileName}</span>
            </div>
            <button
              onClick={downloadClone}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0A65E6] hover:bg-blue-700 text-white text-xs font-medium rounded-lg"
            >
              <Download className="w-4 h-4" /> Download Cloned .zip
            </button>
          </div>

          {result.warnings.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="text-xs font-semibold text-slate-700">
                After-Import Review Notes
              </div>
              {result.warnings.map((w, i) => (
                <div
                  key={i}
                  className={`p-3 rounded-lg text-xs flex items-start gap-2 ${
                    w.severity === 'warn'
                      ? 'bg-amber-50 border border-amber-200 text-amber-900'
                      : 'bg-blue-50 border border-blue-200 text-blue-900'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{w.message}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const CheckExportPanel: React.FC = () => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [report, setReport] = useState<ExportCheckReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleCheck(file: File) {
    setError(null);
    try {
      const res = await checkPSSPExport(file);
      setReport(res);
    } catch (err: any) {
      setError(err?.message || 'Could not inspect this ZIP file.');
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
        <div>
          <h2 className="text-lg font-bold text-[#151515]">Check an Export</h2>
          <p className="text-sm text-slate-600">
            Verify any Pro Suite .zip package before importing. Compares every widget tag in data.json against the attached Word, Excel, or PDF template.
          </p>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept=".zip"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleCheck(f);
            e.target.value = '';
          }}
        />

        <div
          onClick={() => fileRef.current?.click()}
          className="border-2 border-dashed border-slate-300 hover:border-[#0A65E6] rounded-xl p-8 text-center cursor-pointer transition"
        >
          <FileCheck2 className="w-7 h-7 text-[#0A65E6] mx-auto mb-2" />
          <div className="text-sm font-medium text-[#333333]">
            Click to upload a PSSP .zip export to check
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-xs">
            {error}
          </div>
        )}
      </div>

      {report && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-base text-[#151515]">{report.formName}</h3>
              <p className="text-xs text-slate-500">
                Record type: <code>{report.recordType}</code> | Template:{' '}
                <code>{report.templateFileName || 'None'}</code>
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-medium ${
                  report.schemaOk
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-red-50 text-red-700'
                }`}
              >
                {report.schemaOk ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                schema_version &quot;{report.schemaVersion}&quot;
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-medium ${
                  report.hasFormTitle
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-red-50 text-red-700'
                }`}
              >
                {report.hasFormTitle ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                Form Title (-1)
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
              <div className="text-xl font-bold text-emerald-700">{report.matchedTags.length}</div>
              <div className="text-xs text-emerald-800">Matched Tags</div>
            </div>
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
              <div className="text-xl font-bold text-amber-700">{report.missingInTemplate.length}</div>
              <div className="text-xs text-amber-800">Missing in Template</div>
            </div>
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200">
              <div className="text-xl font-bold text-rose-700">
                {report.orphanInTemplate.length + report.pdfBracketErrors.length + report.duplicateTags.length}
              </div>
              <div className="text-xs text-rose-800">Orphans / Errors</div>
            </div>
          </div>

          {report.pdfBracketErrors.length > 0 && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              <strong>PDF Bracket Errors:</strong> {report.pdfBracketErrors.join(', ')} (remove brackets from PDF field names).
            </div>
          )}
          {report.duplicateTags.length > 0 && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              <strong>Duplicate Tags in data.json:</strong> {report.duplicateTags.join(', ')}
            </div>
          )}
          {report.missingInTemplate.length > 0 && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
              <strong>In data.json but not found in template:</strong>{' '}
              <span className="font-mono">{report.missingInTemplate.join(', ')}</span>
            </div>
          )}
          {report.orphanInTemplate.length > 0 && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900">
              <strong>In template but missing from data.json:</strong>{' '}
              <span className="font-mono">{report.orphanInTemplate.join(', ')}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
