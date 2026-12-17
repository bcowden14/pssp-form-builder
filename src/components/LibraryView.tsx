import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  Copy,
  Trash2,
  FolderOpen,
  Search,
  FileText,
  FileSpreadsheet,
  Plus,
  Layers,
  Upload,
} from 'lucide-react';
import type { SavedFormRecord } from '../types/pssp';
import { findModuleForRecordType, getEffectiveFormState, PSSP_MODULES, US_STATES } from '../data/psspCatalog';
import { buildPSSPZip, parsePSSPZip } from '../utils/parsers';

interface LibraryViewProps {
  forms: SavedFormRecord[];
  onOpen: (record: SavedFormRecord) => void;
  onDuplicate: (record: SavedFormRecord) => void;
  onDelete: (id: string) => void;
  onImportLibrary: (records: SavedFormRecord[]) => Promise<void>;
  onNewForm: () => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  forms,
  onOpen,
  onDuplicate,
  onDelete,
  onImportLibrary,
  onNewForm,
}) => {
  const importRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [stateFilter, setStateFilter] = useState('ALL');
  const [moduleFilter, setModuleFilter] = useState('ALL');
  const [kindFilter, setKindFilter] = useState<'ALL' | 'custom_form' | 'custom_module'>('ALL');

  const availableStates = useMemo(() => {
    const set = new Set<string>();
    for (const f of forms) set.add(getEffectiveFormState(f));
    return Array.from(set).sort((a, b) => {
      if (a === 'Unassigned / General') return 1;
      if (b === 'Unassigned / General') return -1;
      return a.localeCompare(b);
    });
  }, [forms]);

  const filtered = useMemo(() => {
    return forms.filter((f) => {
      const st = getEffectiveFormState(f);
      if (stateFilter !== 'ALL' && st !== stateFilter) return false;
      if (moduleFilter !== 'ALL' && f.moduleName !== moduleFilter) return false;
      if (kindFilter !== 'ALL' && f.kind !== kindFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          f.name.toLowerCase().includes(q) ||
          st.toLowerCase().includes(q) ||
          f.moduleName.toLowerCase().includes(q) ||
          f.formTypeLabel.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [forms, query, stateFilter, moduleFilter, kindFilter]);

  const groupedByState = useMemo(() => {
    const map = new Map<string, { customForms: SavedFormRecord[]; customModules: SavedFormRecord[] }>();
    for (const f of filtered) {
      const st = getEffectiveFormState(f);
      if (!map.has(st)) map.set(st, { customForms: [], customModules: [] });
      const bucket = map.get(st)!;
      if (f.kind === 'custom_module') bucket.customModules.push(f);
      else bucket.customForms.push(f);
    }
    return Array.from(map.entries()).sort(([a], [b]) => {
      if (a === 'Unassigned / General') return 1;
      if (b === 'Unassigned / General') return -1;
      return a.localeCompare(b);
    });
  }, [filtered]);

  async function handleQuickExport(record: SavedFormRecord) {
    const blob = await buildPSSPZip(
      record.dataJson,
      record.templateFileName,
      record.templateBase64,
      true,
      record.templateSubtagBindings,
      record.fieldBoxes
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${record.name.replace(/[^a-z0-9_-]+/gi, '_')}.zip`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleExportLibraryBackup() {
    const blob = new Blob([JSON.stringify({ version: 1, forms }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pssp-form-library-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImportFiles(fileList: FileList) {
    const imported: SavedFormRecord[] = [];
    for (const file of Array.from(fileList)) {
      const lower = file.name.toLowerCase();
      try {
        if (lower.endsWith('.zip')) {
          const parsed = await parsePSSPZip(file);
          const cft = parsed.dataJson.custom_form_type;
          const isMod =
            cft.record_type === 'custom_modules' || cft.parenttable === 'custom_modules';
          const modInfo = findModuleForRecordType(cft.record_type);
          const name = cft.name || file.name.replace(/\.zip$/i, '');
          const inferredState = getEffectiveFormState({ name });
          imported.push({
            id: `zip_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            name,
            state: inferredState === 'Unassigned / General' ? undefined : inferredState,
            kind: isMod ? 'custom_module' : 'custom_form',
            moduleName: isMod ? 'Custom Modules' : modInfo.module,
            formTypeLabel: isMod ? 'Custom Module' : modInfo.formTypeLabel,
            updatedAt: new Date().toISOString(),
            sourceType: 'zip',
            dataJson: parsed.dataJson,
            templateFileName: parsed.templateFileName,
            templateFileType: parsed.templateFileType,
            templateBase64: parsed.templateBase64,
          });
        } else if (lower.endsWith('.json')) {
          const parsed = JSON.parse(await file.text());
          const list = Array.isArray(parsed)
            ? parsed
            : Array.isArray(parsed?.forms)
              ? parsed.forms
              : [];
          imported.push(...list);
        }
      } catch {
        // Skip malformed files
      }
    }
    if (imported.length > 0) {
      await onImportLibrary(imported);
    }
  }

  const renderCard = (form: SavedFormRecord) => (
    <div
      key={form.id}
      className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-4 hover:border-[#0A65E6] hover:shadow-sm transition"
    >
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-[#151515] line-clamp-2">{form.name}</h3>
          <span
            className={`shrink-0 text-[11px] font-medium px-2 py-0.5 rounded-full ${
              form.kind === 'custom_module'
                ? 'bg-[#ED591F]/15 text-[#151515]'
                : 'bg-blue-50 text-[#0A65E6]'
            }`}
          >
            {form.kind === 'custom_module' ? 'Module' : 'Form'}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5 text-xs">
          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">
            {form.moduleName} → {form.formTypeLabel}
          </span>
          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600">
            {form.dataJson.custom_form_type_widgets.length} fields
          </span>
          {form.templateFileType === 'docx' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-[#0A65E6]">
              <FileText className="w-3 h-3" /> DOCX
            </span>
          )}
          {form.templateFileType === 'pdf' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#ED591F]/15 text-[#151515]">
              <FileSpreadsheet className="w-3 h-3" /> PDF
            </span>
          )}
        </div>
        <div className="text-xs text-slate-400">
          Updated {new Date(form.updatedAt).toLocaleString()}
        </div>
      </div>

      <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
        <button
          onClick={() => onOpen(form)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-[#151515] hover:bg-[#333333] text-white text-xs font-medium rounded-lg"
        >
          <FolderOpen className="w-3.5 h-3.5" /> Open
        </button>
        <button
          onClick={() => handleQuickExport(form)}
          title="Export PSSP .zip"
          className="p-1.5 text-slate-600 hover:text-[#0A65E6] hover:bg-blue-50 rounded-lg border border-slate-200"
        >
          <Download className="w-4 h-4" />
        </button>
        <button
          onClick={() => onDuplicate(form)}
          title="Duplicate"
          className="p-1.5 text-slate-600 hover:text-[#ED591F] hover:bg-indigo-50 rounded-lg border border-slate-200"
        >
          <Copy className="w-4 h-4" />
        </button>
        <button
          onClick={() => onDelete(form.id)}
          title="Delete"
          className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg border border-slate-200"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#151515]">Saved Form Library</h2>
          <p className="text-sm text-slate-500">
            Organized by State, then Custom Forms and Custom Modules. Synced with your team library.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={importRef}
            type="file"
            accept=".zip,.json"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                handleImportFiles(e.target.files);
              }
              e.target.value = '';
            }}
          />
          <button
            onClick={() => importRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-[#151515] border border-[#CFCFCF] text-xs font-medium rounded-lg transition"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload .zip / .json
          </button>
          <button
            onClick={handleExportLibraryBackup}
            disabled={forms.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 disabled:opacity-40 text-[#151515] border border-[#CFCFCF] text-xs font-medium rounded-lg transition"
          >
            <Download className="w-3.5 h-3.5" />
            Export Library
          </button>
          <button
            onClick={onNewForm}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#0A65E6] hover:bg-[#0852BD] text-white text-xs font-medium rounded-lg shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            New Form / Upload
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search saved forms by name, state, or module..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A65E6]"
          />
        </div>
        <select
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="ALL">All States</option>
          {(availableStates.length > 0 ? availableStates : US_STATES.map((s) => s.name)).map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        <select
          value={moduleFilter}
          onChange={(e) => setModuleFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="ALL">All Modules</option>
          {PSSP_MODULES.map((m) => (
            <option key={m.module} value={m.module}>
              {m.module}
            </option>
          ))}
        </select>
        <select
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value as any)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="ALL">Forms & Modules</option>
          <option value="custom_form">Custom Forms</option>
          <option value="custom_module">Custom Modules</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3">
          <Layers className="w-10 h-10 text-slate-300 mx-auto" />
          <div className="font-semibold text-slate-700">
            {forms.length === 0 ? 'Your Saved Form Library is empty' : 'No forms match your filters'}
          </div>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Upload an existing PSSP .zip, Word .docx, fillable PDF, or scanned form to build and save reusable templates here.
          </p>
          {forms.length === 0 && (
            <button
              onClick={onNewForm}
              className="mt-2 inline-flex items-center gap-2 px-4 py-2 bg-[#0A65E6] text-white text-sm font-medium rounded-lg hover:bg-[#0852BD]"
            >
              <Plus className="w-4 h-4" /> Create Your First Form
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          {groupedByState.map(([stateName, { customForms, customModules }]) => (
            <section key={stateName} className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h3 className="text-lg font-bold text-[#151515]">{stateName}</h3>
                <span className="text-xs font-medium text-slate-500">
                  {customForms.length + customModules.length}{' '}
                  {customForms.length + customModules.length === 1 ? 'item' : 'items'}
                </span>
              </div>

              {customForms.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0A65E6]">
                    Custom Forms ({customForms.length})
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {customForms.map(renderCard)}
                  </div>
                </div>
              )}

              {customModules.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#ED591F]">
                    Custom Modules ({customModules.length})
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {customModules.map(renderCard)}
                  </div>
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
