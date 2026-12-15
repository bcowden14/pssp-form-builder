import React, { useRef, useState } from 'react';
import {
  FileArchive,
  FileText,
  FileSpreadsheet,
  ScanLine,
  PlusCircle,
  Sparkles,
  Upload,
  KeyRound,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import type {
  ExtractedFieldSuggestion,
  FieldOverlayBox,
  FormKind,
  SavedFormRecord,
  TemplateFileType,
} from '../types/pssp';
import { findModuleForRecordType, PSSP_MODULES } from '../data/psspCatalog';
import { createDefaultWidget, createEmptyDataJson } from '../utils/psspFactory';
import {
  arrayBufferToBase64,
  parseDocxTemplate,
  parsePdfTemplate,
  parsePSSPZip,
  parseXlsxTemplate,
} from '../utils/parsers';
import {
  extractFieldsFromTextHeuristic,
  extractFieldsWithGeminiAI,
  getSavedGeminiApiKey,
  saveGeminiApiKey,
} from '../utils/aiExtractor';

interface IntakePanelProps {
  onFormReady: (record: SavedFormRecord) => void;
}

export const IntakePanel: React.FC<IntakePanelProps> = ({ onFormReady }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [apiKey, setApiKey] = useState(() => getSavedGeminiApiKey());
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [showPasteBox, setShowPasteBox] = useState(false);

  const [blankName, setBlankName] = useState('');
  const [blankKind, setBlankKind] = useState<FormKind>('custom_form');
  const [blankModule, setBlankModule] = useState('Cases');
  const [blankFormType, setBlankFormType] = useState('cases');

  const selectedMod = PSSP_MODULES.find((m) => m.module === blankModule) || PSSP_MODULES[2];

  function buildRecordFromSuggestions(
    name: string,
    suggestions: ExtractedFieldSuggestion[],
    sourceType: SavedFormRecord['sourceType'],
    templateFileName: string | null,
    templateFileType: TemplateFileType,
    templateBase64: string | null,
    previewImageBase64?: string | null,
    documentPreviewText?: string | null
  ): SavedFormRecord {
    const dataJson = createEmptyDataJson(name, 'cases', 'cases', templateFileType);
    const widgets = suggestions.map((s, idx) =>
      createDefaultWidget({
        label: s.label,
        cftw_tag: s.cftw_tag,
        widget: s.widget,
        required: s.required,
        label_position: s.label_position,
        row_num: s.row_num !== undefined ? s.row_num : idx,
        col_num: s.col_num !== undefined ? s.col_num : 0,
        cbo_name: s.cbo_name ?? (s.widget === 'cbocustom' ? s.label : null),
        additional_widget_info: s.additional_widget_info,
        printing_behaviors:
          templateFileType === 'pdf' && s.dropdownOptions && s.dropdownOptions.length > 0
            ? 'pdf_field_map'
            : 'print_desc',
      })
    );
    dataJson.custom_form_type_widgets = widgets;

    // Build interactive FieldOverlayBox array for PDFs and scanned images
    const fieldBoxes: FieldOverlayBox[] = [];
    suggestions.forEach((s, idx) => {
      const w = widgets[idx];
      if (s.box) {
        fieldBoxes.push({
          widgetId: w.custom_form_type_widgetsid,
          ...s.box,
        });
      } else if (templateFileType === 'pdf' || previewImageBase64) {
        // Auto-place cleanly in a 2-column grid for scanned PDFs / images so user can drag & resize
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        fieldBoxes.push({
          widgetId: w.custom_form_type_widgetsid,
          pageIndex: 0,
          x: col === 0 ? 0.06 : 0.52,
          y: Math.min(0.92, 0.1 + row * 0.055),
          width: 0.4,
          height: 0.032,
          sourcePdfFieldName: s.sourcePdfFieldName,
        });
      }
    });

    // Auto-populate custom_form_field_mappings for dropdowns with detected options
    suggestions.forEach((s, idx) => {
      if (s.dropdownOptions && s.dropdownOptions.length > 0) {
        const w = widgets[idx];
        const map: Record<string, string> = {};
        s.dropdownOptions.forEach((opt) => {
          map[opt] = opt;
        });
        dataJson.custom_form_field_mappings.push({
          field_tag: w.cftw_tag,
          custom_form_type_widgetsid: w.custom_form_type_widgetsid,
          field_mappings: map,
        });
      }
    });

    return {
      id: crypto.randomUUID(),
      name,
      kind: 'custom_form',
      moduleName: 'Cases',
      formTypeLabel: 'Case',
      updatedAt: new Date().toISOString(),
      sourceType,
      dataJson,
      templateFileName,
      templateFileType,
      templateBase64,
      previewImageBase64: previewImageBase64 ?? null,
      documentPreviewText: documentPreviewText ?? null,
      fieldBoxes: fieldBoxes.length > 0 ? fieldBoxes : undefined,
    };
  }

  async function handleFile(file: File) {
    setErrorMsg(null);
    setBusy(true);
    const lower = file.name.toLowerCase();

    try {
      // 1. Existing PSSP .zip export
      if (lower.endsWith('.zip')) {
        setStatusMsg('Extracting PSSP data.json and template from ZIP...');
        const { dataJson, templateFileName, templateFileType, templateBase64 } =
          await parsePSSPZip(file);
        const modInfo = findModuleForRecordType(dataJson.custom_form_type.record_type);
        const record: SavedFormRecord = {
          id: crypto.randomUUID(),
          name: dataJson.custom_form_type.name || file.name.replace(/\.zip$/i, ''),
          kind: dataJson.custom_form_type.record_type === 'custom_modules' ? 'custom_module' : 'custom_form',
          moduleName: modInfo.module,
          formTypeLabel: modInfo.formTypeLabel,
          updatedAt: new Date().toISOString(),
          sourceType: 'zip',
          dataJson,
          templateFileName,
          templateFileType,
          templateBase64,
        };
        onFormReady(record);
        return;
      }

      // 2. Word document (.docx)
      if (lower.endsWith('.docx')) {
        setStatusMsg('Scanning Word document for labels and {tag} placeholders...');
        const parsed = await parseDocxTemplate(file);
        const formName = file.name.replace(/\.docx$/i, '');
        const record = buildRecordFromSuggestions(
          formName,
          parsed.suggestedFields,
          'docx',
          file.name,
          'docx',
          parsed.base64,
          null,
          parsed.plainTextPreview
        );
        onFormReady(record);
        return;
      }

      // 2b. Excel workbook (.xlsx)
      if (lower.endsWith('.xlsx')) {
        setStatusMsg('Analyzing Excel workbook cells and labels...');
        const parsed = await parseXlsxTemplate(file);
        const formName = file.name.replace(/\.xlsx$/i, '');
        const record = buildRecordFromSuggestions(
          formName,
          parsed.suggestedFields,
          'xlsx',
          file.name,
          'xlsx',
          parsed.base64,
          null,
          parsed.plainTextPreview
        );
        onFormReady(record);
        return;
      }

      // 3. PDF (Fillable AcroForm or Flat/Scanned PDF)
      if (lower.endsWith('.pdf')) {
        setStatusMsg('Inspecting PDF for fillable AcroForm fields...');
        const parsed = await parsePdfTemplate(file);
        const formName = file.name.replace(/\.pdf$/i, '');

        if (parsed.isFillable) {
          const record = buildRecordFromSuggestions(
            formName,
            parsed.suggestedFields,
            'pdf_fillable',
            file.name,
            'pdf',
            parsed.base64
          );
          onFormReady(record);
          return;
        }

        // Flat / scanned PDF -> use Gemini AI if key is configured
        if (apiKey.trim()) {
          setStatusMsg('Flat/scanned PDF detected. running Gemini Vision AI field extraction...');
          const aiRes = await extractFieldsWithGeminiAI(
            parsed.base64,
            'application/pdf',
            apiKey.trim(),
            true
          );
          const record = buildRecordFromSuggestions(
            aiRes.formName || formName,
            aiRes.fields,
            'pdf_flat',
            file.name,
            'pdf',
            parsed.base64
          );
          onFormReady(record);
          return;
        } else {
          // Open with empty fields & prompt user to add key or add fields manually
          const record = buildRecordFromSuggestions(
            formName,
            [],
            'pdf_flat',
            file.name,
            'pdf',
            parsed.base64
          );
          onFormReady(record);
          return;
        }
      }

      // 4. Image of a physical form (PNG, JPG, WEBP)
      if (/\.(png|jpe?g|webp)$/i.test(lower)) {
        const buf = await file.arrayBuffer();
        const base64 = arrayBufferToBase64(buf);
        const mime = file.type || 'image/png';
        const formName = file.name.replace(/\.(png|jpe?g|webp)$/i, '');

        if (apiKey.trim()) {
          setStatusMsg('Running Gemini Vision AI/OCR on form image...');
          const aiRes = await extractFieldsWithGeminiAI(base64, mime, apiKey.trim(), false);
          const record = buildRecordFromSuggestions(
            aiRes.formName || formName,
            aiRes.fields,
            'image',
            null,
            null,
            null,
            `data:${mime};base64,${base64}`
          );
          onFormReady(record);
          return;
        } else {
          setErrorMsg(
            'Image uploaded! Add your Gemini API key above to run AI/OCR field extraction, or use "Paste Form Text" below for offline extraction.'
          );
          setShowKeyInput(true);
          return;
        }
      }

      setErrorMsg('Unsupported file type. Upload a .zip, .docx, .pdf, .png, .jpg, or .webp file.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to parse uploaded file.');
    } finally {
      setBusy(false);
      setStatusMsg(null);
    }
  }

  function handleCreateBlank() {
    const name = blankName.trim() || 'Untitled Custom Form';
    const ft = selectedMod.formTypes.find((f) => f.record_type === blankFormType) || selectedMod.formTypes[0];
    const dataJson = createEmptyDataJson(name, ft.record_type, ft.parenttable, null);
    const record: SavedFormRecord = {
      id: crypto.randomUUID(),
      name,
      kind: blankKind,
      moduleName: selectedMod.module,
      formTypeLabel: ft.label,
      updatedAt: new Date().toISOString(),
      sourceType: 'blank',
      dataJson,
      templateFileName: null,
      templateFileType: null,
      templateBase64: null,
    };
    onFormReady(record);
  }

  function handleCreateFromPastedText() {
    if (!pasteText.trim()) return;
    const fields = extractFieldsFromTextHeuristic(pasteText, false);
    const record = buildRecordFromSuggestions(
      'Extracted Form',
      fields,
      'blank',
      null,
      null,
      null
    );
    onFormReady(record);
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header + AI Key Bar */}
      <div className="cs-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5">
        <div>
          <div className="cs-accent-cut mb-2.5" />
          <h2 className="cs-font-header uppercase text-2xl text-[#151515] leading-tight">
            Build a Pro Suite Custom Form or Module
          </h2>
          <p className="text-sm text-[#333333] mt-1">
            Upload an agency form (Word, Excel, fillable PDF, or scan), or start from scratch.
          </p>
        </div>
        <button
          onClick={() => setShowKeyInput((v) => !v)}
          className={`cs-font-sub inline-flex items-center gap-2 px-3.5 py-2 rounded text-[15px] border transition ${
            apiKey
              ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
              : 'bg-white text-[#151515] border-[#CFCFCF] hover:border-[#ED591F]'
          }`}
        >
          <KeyRound className="w-4 h-4 text-[#ED591F]" />
          {apiKey ? 'Gemini AI Key Saved' : 'Set Gemini AI Key (OCR)'}
        </button>
      </div>

      {showKeyInput && (
        <div className="bg-[#151515] text-white p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <Sparkles className="w-5 h-5 text-[#ED591F] shrink-0" />
          <div className="flex-1 text-sm">
            <div className="font-medium">Gemini Vision API Key (stored locally in your browser)</div>
            <div className="text-slate-400 text-xs">
              Used only when extracting fields from scanned/flat PDFs or images. Never sent to any third-party server.
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIza..."
              className="bg-[#333333] border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white w-full sm:w-64 focus:outline-none focus:border-blue-400"
            />
            <button
              onClick={() => {
                saveGeminiApiKey(apiKey);
                setShowKeyInput(false);
              }}
              className="px-3 py-1.5 bg-[#0A65E6] hover:bg-[#0852BD] rounded-lg text-sm font-medium shrink-0"
            >
              Save
            </button>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl flex items-start gap-3 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>{errorMsg}</div>
        </div>
      )}

      {/* Dropzone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files?.[0];
          if (f) handleFile(f);
        }}
        onClick={() => !busy && fileInputRef.current?.click()}
        className="bg-white border-2 border-dashed border-slate-300 hover:border-[#0A65E6] hover:bg-blue-50/30 transition rounded-2xl p-10 text-center cursor-pointer"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".zip,.docx,.doc,.xlsx,.xls,.pdf,.png,.jpg,.jpeg,.webp"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
            e.target.value = '';
          }}
        />
        {busy ? (
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-10 h-10 text-[#0A65E6] animate-spin" />
            <div className="font-medium text-[#333333]">{statusMsg || 'Processing file...'}</div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#0A65E6] flex items-center justify-center">
              <Upload className="w-7 h-7" />
            </div>
            <div className="text-base font-semibold text-[#151515]">
              Drop an agency form here or click to browse
            </div>
            <div className="flex flex-wrap justify-center gap-2 text-xs text-slate-500 max-w-2xl">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100">
                <FileText className="w-3.5 h-3.5 text-[#0A65E6]" /> Word (.docx)
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100">
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" /> Excel (.xlsx)
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100">
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#ED591F]" /> Fillable PDF
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100">
                <ScanLine className="w-3.5 h-3.5 text-[#ED591F]" /> Scanned PDF / Image (AI/OCR)
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100">
                <FileArchive className="w-3.5 h-3.5 text-[#ED591F]" /> PSSP .zip Export
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom 2 cards: Start Blank + Paste Text */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 font-semibold text-[#151515]">
            <PlusCircle className="w-5 h-5 text-[#0A65E6]" />
            Start Blank Form or Module
          </div>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Form / Module Name</label>
              <input
                type="text"
                value={blankName}
                onChange={(e) => setBlankName(e.target.value)}
                placeholder="e.g., Drone Deployment Form"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A65E6]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Type</label>
                <select
                  value={blankKind}
                  onChange={(e) => setBlankKind(e.target.value as FormKind)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="custom_form">Custom Form</option>
                  <option value="custom_module">Custom Module</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">PSSP Module</label>
                <select
                  value={blankModule}
                  onChange={(e) => {
                    const m = e.target.value;
                    setBlankModule(m);
                    const found = PSSP_MODULES.find((x) => x.module === m);
                    if (found?.formTypes[0]) setBlankFormType(found.formTypes[0].record_type);
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {PSSP_MODULES.map((m) => (
                    <option key={m.module} value={m.module}>
                      {m.module}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Record / Form Type</label>
              <select
                value={blankFormType}
                onChange={(e) => setBlankFormType(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {selectedMod.formTypes.map((ft) => (
                  <option key={ft.record_type} value={ft.record_type}>
                    {ft.label} ({ft.record_type})
                  </option>
                ))}
              </select>
            </div>
            <button
              onClick={handleCreateBlank}
              className="w-full py-2.5 bg-[#151515] hover:bg-[#333333] text-white text-sm font-medium rounded-lg transition"
            >
              Create Blank {blankKind === 'custom_module' ? 'Custom Module' : 'Custom Form'}
            </button>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-[#151515]">
              <Sparkles className="w-5 h-5 text-[#ED591F]" />
              Quick Extract from Pasted Field List
            </div>
            <button
              onClick={() => setShowPasteBox((v) => !v)}
              className="text-xs text-[#0A65E6] hover:underline"
            >
              {showPasteBox ? 'Hide' : 'Expand'}
            </button>
          </div>
          <p className="text-xs text-slate-500">
            No API key? Paste field labels (one per line) copied from a PDF or Word doc to auto-generate PSSP widgets and tags.
          </p>
          <textarea
            rows={5}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder={'Case Number\nIncident Date/Time\nReporting Officer\nDefendant Name\nSupervisor Signature\nNarrative Comments'}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A65E6] font-mono"
          />
          <button
            onClick={handleCreateFromPastedText}
            disabled={!pasteText.trim()}
            className="w-full py-2.5 bg-[#ED591F] hover:bg-[#D94D16] disabled:opacity-40 text-[#151515] font-semibold text-sm font-medium rounded-lg transition"
          >
            Generate Fields & Open Editor
          </button>
        </div>
      </div>
    </div>
  );
};
