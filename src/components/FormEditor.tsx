import React, { useRef, useState } from 'react';
import {
  Save,
  Download,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Copy,
  FileText,
  FileSpreadsheet,
  Code2,
  Tags,
  AlertTriangle,
  Check,
  Database,
  Upload,
  Eye,
  LayoutGrid,
  SlidersHorizontal,
  Search,
  FileDown,
} from 'lucide-react';
import type {
  CustomFormFieldMapping,
  CustomFormTypeWidget,
  FieldOverlayBox,
  FormKind,
  FormLayout,
  LabelPosition,
  PrintingBehavior,
  SavedFormRecord,
} from '../types/pssp';
import {
  COMMON_DATA_ITEMS,
  formatTemplateTag,
  getEffectiveFormState,
  getSubtagsForWidget,
  PSSP_MODULES,
  PSSP_STD_LISTS,
  PSSP_WIDGETS,
  sanitizeTag,
  US_STATES,
} from '../data/psspCatalog';
import { createDefaultWidget } from '../utils/psspFactory';
import { arrayBufferToBase64, buildPSSPZip, getReusableFieldKey } from '../utils/parsers';
import { generateBuildSheetMarkdown } from '../utils/consultantTools';
import { VisualFormPreview } from './VisualFormPreview';

interface FormEditorProps {
  record: SavedFormRecord;
  onChange: (updated: SavedFormRecord) => void;
  onSaveToLibrary: (record: SavedFormRecord) => Promise<void>;
}

export const FormEditor: React.FC<FormEditorProps> = ({
  record,
  onChange,
  onSaveToLibrary,
}) => {
  const templateInputRef = useRef<HTMLInputElement>(null);
  const [selectedId, setSelectedId] = useState<number | null>(
    record.dataJson.custom_form_type_widgets.find((w) => w.row_num >= 0)?.custom_form_type_widgetsid ?? null
  );
  const hasVisualDoc = Boolean(
    record.templateBase64 || record.previewImageBase64 || record.documentPreviewText
  );
  const [workspaceMode, setWorkspaceMode] = useState<'preview' | 'layout'>(
    hasVisualDoc ? 'preview' : 'layout'
  );
  const [rightTab, setRightTab] = useState<'fields' | 'inspector' | 'tags' | 'json'>('fields');
  const [savedToast, setSavedToast] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [copiedTag, setCopiedTag] = useState<string | null>(null);
  const [newMapKey, setNewMapKey] = useState('');
  const [newMapVal, setNewMapVal] = useState('');
  const [newBindingField, setNewBindingField] = useState('');
  const [newBindingSubtag, setNewBindingSubtag] = useState('');
  const [fieldSearch, setFieldSearch] = useState('');

  const { dataJson } = record;
  const widgets = dataJson.custom_form_type_widgets;
  const selectedWidget =
    widgets.find((w) => w.custom_form_type_widgetsid === selectedId) || null;
  const isPdf = record.templateFileType === 'pdf';

  const currentModule =
    PSSP_MODULES.find((m) => m.module === record.moduleName) || PSSP_MODULES[2];

  function updateFormMeta(patch: Partial<SavedFormRecord['dataJson']['custom_form_type']>) {
    onChange({
      ...record,
      name: patch.name !== undefined ? patch.name : record.name,
      updatedAt: new Date().toISOString(),
      dataJson: {
        ...dataJson,
        custom_form_type: {
          ...dataJson.custom_form_type,
          ...patch,
        },
      },
    });
  }

  function updateWidgets(nextWidgets: CustomFormTypeWidget[]) {
    onChange({
      ...record,
      updatedAt: new Date().toISOString(),
      dataJson: {
        ...dataJson,
        custom_form_type_widgets: nextWidgets,
      },
    });
  }

  function updateWidgetById(widgetId: number, patch: Partial<CustomFormTypeWidget>) {
    updateWidgets(
      widgets.map((w) =>
        w.custom_form_type_widgetsid === widgetId ? { ...w, ...patch } : w
      )
    );
  }

  function updateBoxes(nextBoxes: FieldOverlayBox[]) {
    onChange({
      ...record,
      fieldBoxes: nextBoxes,
      updatedAt: new Date().toISOString(),
    });
  }

  function nextSafeWidgetId(): number {
    const maxId = widgets.reduce((m, w) => Math.max(m, w.custom_form_type_widgetsid || 0), 50000);
    return maxId + 1;
  }

  function handleAddFieldOnCanvas(pageIndex: number) {
    const visibleCount = widgets.filter((w) => w.row_num >= 0 && w.widget !== 'header').length;
    const nextTag = String(visibleCount + 1);
    const maxRow = widgets.reduce((m, w) => Math.max(m, w.row_num), -1);
    const newW = createDefaultWidget({
      custom_form_type_widgetsid: nextSafeWidgetId(),
      widget: 'zlineedit',
      label: `Field ${nextTag}`,
      cftw_tag: nextTag,
      row_num: maxRow + 1,
      col_num: 0,
    });
    const newBox: FieldOverlayBox = {
      widgetId: newW.custom_form_type_widgetsid,
      pageIndex,
      x: 0.12,
      y: 0.14,
      width: 0.28,
      height: 0.032,
    };
    onChange({
      ...record,
      updatedAt: new Date().toISOString(),
      dataJson: {
        ...dataJson,
        custom_form_type_widgets: [...widgets, newW],
      },
      fieldBoxes: [...(record.fieldBoxes || []), newBox],
    });
    setSelectedId(newW.custom_form_type_widgetsid);
  }

  function handlePlaceCopyOfSelected(pageIndex: number) {
    if (!selectedWidget || selectedWidget.widget === 'header') return;
    const existingForField = (record.fieldBoxes || []).filter(
      (b) => b.widgetId === selectedWidget.custom_form_type_widgetsid
    );
    const refBox = existingForField[existingForField.length - 1];
    const newBox: FieldOverlayBox = {
      widgetId: selectedWidget.custom_form_type_widgetsid,
      pageIndex,
      x: refBox ? Math.min(0.85, refBox.x + 0.02) : 0.12,
      y: refBox ? Math.min(0.92, refBox.y + 0.04) : 0.14,
      width: refBox ? refBox.width : 0.28,
      height: refBox ? refBox.height : 0.032,
    };
    updateBoxes([...(record.fieldBoxes || []), newBox]);
  }

  function handleRemoveSingleBox(boxIndex: number) {
    const nextBoxes = (record.fieldBoxes || []).filter((_, i) => i !== boxIndex);
    onChange({
      ...record,
      fieldBoxes: nextBoxes.length > 0 ? nextBoxes : undefined,
      updatedAt: new Date().toISOString(),
    });
  }

  function handleMergeSelectedInto(targetWidgetId: number) {
    if (!selectedWidget || selectedWidget.custom_form_type_widgetsid === targetWidgetId) return;
    const sourceId = selectedWidget.custom_form_type_widgetsid;
    const nextWidgets = widgets.filter((w) => w.custom_form_type_widgetsid !== sourceId);
    const nextBoxes = (record.fieldBoxes || []).map((b) =>
      b.widgetId === sourceId ? { ...b, widgetId: targetWidgetId } : b
    );
    const nextMappings = (dataJson.custom_form_field_mappings || []).filter(
      (m) => m.custom_form_type_widgetsid !== sourceId
    );
    onChange({
      ...record,
      updatedAt: new Date().toISOString(),
      dataJson: {
        ...dataJson,
        custom_form_type_widgets: nextWidgets,
        custom_form_field_mappings: nextMappings,
      },
      fieldBoxes: nextBoxes.length > 0 ? nextBoxes : undefined,
    });
    setSelectedId(targetWidgetId);
  }

  function handleMergeDuplicateFields() {
    const keptByKey = new Map<string, CustomFormTypeWidget>();
    const redirectId = new Map<number, number>();
    const nextWidgets: CustomFormTypeWidget[] = [];

    for (const w of widgets) {
      if (w.row_num < 0 || w.widget === 'header') {
        nextWidgets.push(w);
        continue;
      }
      const key = getReusableFieldKey(w.label, w.widget);
      if (key && keptByKey.has(key)) {
        redirectId.set(w.custom_form_type_widgetsid, keptByKey.get(key)!.custom_form_type_widgetsid);
      } else {
        if (key) keptByKey.set(key, w);
        nextWidgets.push(w);
      }
    }

    if (redirectId.size === 0) {
      window.alert(
        'No identical duplicate field labels were found. To link two fields with different labels (e.g., "UC Number" and "Case #"), select the duplicate field and choose an existing field under "Reuse Existing Field".'
      );
      return;
    }

    const nextBoxes = (record.fieldBoxes || []).map((b) =>
      redirectId.has(b.widgetId) ? { ...b, widgetId: redirectId.get(b.widgetId)! } : b
    );
    const nextMappings = (dataJson.custom_form_field_mappings || []).filter(
      (m) => !redirectId.has(m.custom_form_type_widgetsid)
    );

    onChange({
      ...record,
      updatedAt: new Date().toISOString(),
      dataJson: {
        ...dataJson,
        custom_form_type_widgets: nextWidgets,
        custom_form_field_mappings: nextMappings,
      },
      fieldBoxes: nextBoxes.length > 0 ? nextBoxes : undefined,
    });
    if (selectedId && redirectId.has(selectedId)) {
      setSelectedId(redirectId.get(selectedId)!);
    }
  }

  function updateMappings(nextMappings: CustomFormFieldMapping[]) {
    onChange({
      ...record,
      updatedAt: new Date().toISOString(),
      dataJson: {
        ...dataJson,
        custom_form_field_mappings: nextMappings,
      },
    });
  }

  function handleAddWidget(widgetType = 'zlineedit', label = 'New Field', extra?: Partial<CustomFormTypeWidget>) {
    const visibleCount = widgets.filter((w) => w.row_num >= 0 && w.widget !== 'header').length;
    const nextTag = String(visibleCount + 1);
    const maxRow = widgets.reduce((m, w) => Math.max(m, w.row_num), -1);
    const newW = createDefaultWidget({
      custom_form_type_widgetsid: nextSafeWidgetId(),
      widget: widgetType,
      label,
      cftw_tag: widgetType === 'header' ? `hdr_${widgets.length + 1}` : nextTag,
      row_num: maxRow + 1,
      col_num: 0,
      ...extra,
    });
    updateWidgets([...widgets, newW]);
    setSelectedId(newW.custom_form_type_widgetsid);
  }

  function handleRenumberTags() {
    let seq = 1;
    updateWidgets(
      widgets.map((w) => {
        if (w.row_num < 0 || w.widget === 'header') return w;
        return { ...w, cftw_tag: String(seq++) };
      })
    );
  }

  function handleUpdateSelected(patch: Partial<CustomFormTypeWidget>) {
    if (!selectedWidget) return;
    updateWidgetById(selectedWidget.custom_form_type_widgetsid, patch);
  }

  function handleMove(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= widgets.length) return;
    const copy = [...widgets];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    updateWidgets(copy.map((w, i) => ({ ...w, row_num: i })));
  }

  function handleDeleteWidget(id: number) {
    const next = widgets.filter((w) => w.custom_form_type_widgetsid !== id);
    const nextBoxes = (record.fieldBoxes || []).filter((b) => b.widgetId !== id);
    const nextMappings = (dataJson.custom_form_field_mappings || []).filter(
      (m) => m.custom_form_type_widgetsid !== id
    );
    onChange({
      ...record,
      updatedAt: new Date().toISOString(),
      dataJson: {
        ...dataJson,
        custom_form_type_widgets: next,
        custom_form_field_mappings: nextMappings,
      },
      fieldBoxes: nextBoxes.length > 0 ? nextBoxes : undefined,
    });
    if (selectedId === id) {
      setSelectedId(next.find((w) => w.row_num >= 0)?.custom_form_type_widgetsid ?? null);
    }
  }

  async function handleSave() {
    await onSaveToLibrary(record);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  }

  async function handleExportZip() {
    setExporting(true);
    try {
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
    } finally {
      setExporting(false);
    }
  }

  async function handleAttachTemplate(file: File) {
    const lower = file.name.toLowerCase();
    if (!/\.(docx|doc|xlsx|xls|pdf)$/i.test(lower)) return;
    const base64 = arrayBufferToBase64(await file.arrayBuffer());
    const ft = lower.endsWith('.pdf')
      ? 'pdf'
      : lower.endsWith('.doc')
        ? 'doc'
        : lower.endsWith('.xlsx')
          ? 'xlsx'
          : lower.endsWith('.xls')
            ? 'xls'
            : 'docx';
    onChange({
      ...record,
      templateFileName: file.name,
      templateFileType: ft,
      templateBase64: base64,
      updatedAt: new Date().toISOString(),
      dataJson: {
        ...dataJson,
        custom_form_type: {
          ...dataJson.custom_form_type,
          filetype: ft,
          property_desc: file.name.replace(/\.(docx|doc|xlsx|xls|pdf)$/i, ''),
          property_subtype: 'attached_doc',
        },
      },
    });
    setWorkspaceMode('preview');
  }

  // PDF field mapping for selected widget
  const selectedMapping = selectedWidget
    ? dataJson.custom_form_field_mappings.find(
        (m) => m.custom_form_type_widgetsid === selectedWidget.custom_form_type_widgetsid
      )
    : undefined;

  function addMappingEntry() {
    if (!selectedWidget || !newMapKey.trim()) return;
    const k = newMapKey.trim();
    const v = newMapVal.trim() || k;
    const existing = dataJson.custom_form_field_mappings.find(
      (m) => m.custom_form_type_widgetsid === selectedWidget.custom_form_type_widgetsid
    );
    if (existing) {
      updateMappings(
        dataJson.custom_form_field_mappings.map((m) =>
          m.custom_form_type_widgetsid === selectedWidget.custom_form_type_widgetsid
            ? { ...m, field_tag: selectedWidget.cftw_tag, field_mappings: { ...m.field_mappings, [k]: v } }
            : m
        )
      );
    } else {
      updateMappings([
        ...dataJson.custom_form_field_mappings,
        {
          field_tag: selectedWidget.cftw_tag,
          custom_form_type_widgetsid: selectedWidget.custom_form_type_widgetsid,
          field_mappings: { [k]: v },
        },
      ]);
    }
    setNewMapKey('');
    setNewMapVal('');
  }

  function removeMappingEntry(keyToRemove: string) {
    if (!selectedWidget || !selectedMapping) return;
    const nextMap = { ...selectedMapping.field_mappings };
    delete nextMap[keyToRemove];
    updateMappings(
      dataJson.custom_form_field_mappings.map((m) =>
        m.custom_form_type_widgetsid === selectedWidget.custom_form_type_widgetsid
          ? { ...m, field_mappings: nextMap }
          : m
      )
    );
  }

  function copyFormattedTag(tag: string) {
    const formatted = isPdf ? tag : `{${tag}}`;
    navigator.clipboard.writeText(formatted);
    setCopiedTag(tag);
    setTimeout(() => setCopiedTag(null), 1500);
  }

  const pdfBracketWarnings = isPdf
    ? widgets.filter((w) => /[\[\]{}]/.test(w.cftw_tag))
    : [];

  return (
    <div className="space-y-4">
      {/* Top Form Configuration Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
            <input
              type="text"
              value={record.name}
              onChange={(e) =>
                updateFormMeta({
                  name: e.target.value,
                  tag: sanitizeTag(e.target.value),
                })
              }
              className="text-lg font-bold text-[#151515] bg-transparent border-b border-transparent hover:border-slate-300 focus:border-[#0A65E6] focus:outline-none px-1 py-0.5 min-w-[220px]"
            />
            <select
              value={record.kind}
              onChange={(e) => {
                const nextKind = e.target.value as FormKind;
                const isMod = nextKind === 'custom_module';
                onChange({
                  ...record,
                  kind: nextKind,
                  updatedAt: new Date().toISOString(),
                  dataJson: {
                    ...dataJson,
                    custom_form_type: {
                      ...dataJson.custom_form_type,
                      record_type: isMod ? 'custom_modules' : currentModule.formTypes[0].record_type,
                      parenttable: isMod ? 'custom_modules' : currentModule.formTypes[0].parenttable,
                      edit_by_default: isMod ? true : dataJson.custom_form_type.edit_by_default,
                    },
                  },
                });
              }}
              className="text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50"
            >
              <option value="custom_form">Custom Form</option>
              <option value="custom_module">Custom Module</option>
            </select>
            <select
              value={record.state || (getEffectiveFormState(record) === 'Unassigned / General' ? '' : getEffectiveFormState(record))}
              onChange={(e) =>
                onChange({
                  ...record,
                  state: e.target.value || undefined,
                  updatedAt: new Date().toISOString(),
                })
              }
              title="State for Saved Form Library organization"
              className="text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50"
            >
              <option value="">State: Unassigned / General</option>
              {US_STATES.map((st) => (
                <option key={st.code} value={st.name}>
                  {st.name} ({st.code})
                </option>
              ))}
            </select>
            <span className="text-xs text-slate-400 font-mono">
              schema_v{dataJson.schema_version}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={templateInputRef}
              type="file"
              accept=".docx,.doc,.xlsx,.xls,.pdf"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleAttachTemplate(f);
                e.target.value = '';
              }}
            />
            <button
              onClick={() => templateInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700"
            >
              <Upload className="w-3.5 h-3.5" />
              {record.templateFileName ? `Template: ${record.templateFileName}` : 'Attach Word / Excel / PDF'}
            </button>

            <button
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[#333333]"
            >
              {savedToast ? <Check className="w-4 h-4 text-emerald-600" /> : <Save className="w-4 h-4" />}
              {savedToast ? 'Saved!' : 'Save to Library'}
            </button>

            <button
              onClick={() => {
                const md = generateBuildSheetMarkdown(record);
                const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${record.name.replace(/[^a-z0-9 _-]+/gi, '').trim() || 'Form'} - Build Sheet.md`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              title="Download printable consultant Build Sheet and after-import checklist"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[#333333]"
            >
              <FileDown className="w-4 h-4" />
              Build Sheet
            </button>

            <button
              onClick={handleExportZip}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-[#0A65E6] hover:bg-blue-700 text-white shadow-xs"
            >
              <Download className="w-4 h-4" />
              {exporting ? 'Packaging...' : 'Export PSSP .zip'}
            </button>
          </div>
        </div>

        {/* Module / Record Type / Layout / Open Mode row */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-3 border-t border-slate-100 text-xs">
          <div>
            <label className="block text-slate-500 mb-1">Module</label>
            <select
              value={record.moduleName}
              onChange={(e) => {
                const mod = PSSP_MODULES.find((m) => m.module === e.target.value);
                if (!mod) return;
                const ft = mod.formTypes[0];
                onChange({
                  ...record,
                  moduleName: mod.module,
                  formTypeLabel: ft.label,
                  updatedAt: new Date().toISOString(),
                  dataJson: {
                    ...dataJson,
                    custom_form_type: {
                      ...dataJson.custom_form_type,
                      record_type: ft.record_type,
                      parenttable: ft.parenttable,
                    },
                  },
                });
              }}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
            >
              {PSSP_MODULES.map((m) => (
                <option key={m.module} value={m.module}>
                  {m.module}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-500 mb-1">Form Type</label>
            <select
              value={dataJson.custom_form_type.record_type}
              onChange={(e) => {
                const ft = currentModule.formTypes.find((f) => f.record_type === e.target.value);
                if (!ft) return;
                onChange({
                  ...record,
                  formTypeLabel: ft.label,
                  updatedAt: new Date().toISOString(),
                  dataJson: {
                    ...dataJson,
                    custom_form_type: {
                      ...dataJson.custom_form_type,
                      record_type: ft.record_type,
                      parenttable: ft.parenttable,
                    },
                  },
                });
              }}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
            >
              {currentModule.formTypes.map((ft) => (
                <option key={ft.record_type} value={ft.record_type}>
                  {ft.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-500 mb-1">Layout</label>
            <select
              value={dataJson.custom_form_type.layout}
              onChange={(e) => updateFormMeta({ layout: e.target.value as FormLayout })}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
            >
              <option value="row">Rows</option>
              <option value="column">Columns</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-500 mb-1">Open Mode</label>
            <select
              value={dataJson.custom_form_type.edit_by_default ? 'edit' : 'view'}
              onChange={(e) => updateFormMeta({ edit_by_default: e.target.value === 'edit' })}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
            >
              <option value="view">View (Print Preview)</option>
              <option value="edit">Edit Mode</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-500 mb-1">Template Tag Syntax</label>
            <div className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 font-mono flex items-center gap-1.5">
              {isPdf ? (
                <>
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#ED591F]" /> PDF: 1, 2, 3 (no {'{}'})
                </>
              ) : (
                <>
                  <FileText className="w-3.5 h-3.5 text-[#0A65E6]" /> Word/Excel: {'{1}, {2}, {3}'}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {pdfBracketWarnings.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            <strong>PDF Tag Rule:</strong> {pdfBracketWarnings.length} field(s) contain brackets in their tag. Public Safety Suite Pro cannot read brackets in PDF templates.
          </span>
        </div>
      )}

      {/* Workspace Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-xl text-xs font-medium">
          <button
            type="button"
            onClick={() => setWorkspaceMode('preview')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition ${
              workspaceMode === 'preview'
                ? 'bg-white text-[#151515] shadow-xs'
                : 'text-slate-600 hover:text-[#151515]'
            }`}
          >
            <Eye className="w-3.5 h-3.5 text-[#0A65E6]" />
            Visual Preview & Positioning
          </button>
          <button
            type="button"
            onClick={() => setWorkspaceMode('layout')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition ${
              workspaceMode === 'layout'
                ? 'bg-white text-[#151515] shadow-xs'
                : 'text-slate-600 hover:text-[#151515]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5 text-[#ED591F]" />
            Row & Column Layout
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleMergeDuplicateFields}
            title="Merge duplicate fields with the same label so they share one data field and tag across all placements"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium rounded-lg"
          >
            Merge Duplicates
          </button>
          <button
            onClick={handleRenumberTags}
            title="Renumber all field tags sequentially 1, 2, 3..."
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium rounded-lg"
          >
            Renumber 1, 2, 3...
          </button>
          <button
            onClick={() => handleAddWidget('zlineedit', `Field ${widgets.filter((w) => w.row_num >= 0).length + 1}`)}
            className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#0A65E6] hover:bg-[#0852BD] text-white text-xs font-medium rounded-lg"
          >
            <Plus className="w-3.5 h-3.5" /> Add Field
          </button>
          <button
            onClick={() =>
              handleAddWidget('zlabel', 'Case Number', {
                additional_widget_info: 'cases.case_number',
              })
            }
            className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#333333] hover:bg-[#151515] text-white text-xs font-medium rounded-lg"
          >
            <Database className="w-3.5 h-3.5" /> Add Data Item
          </button>
        </div>
      </div>

      {/* Main 2-column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Visual Document Preview (draggable/resizable) OR Row & Column Layout */}
        <div className="lg:col-span-7">
          {workspaceMode === 'preview' ? (
            <VisualFormPreview
              record={record}
              selectedWidgetId={selectedId}
              onSelectWidget={(id) => setSelectedId(id)}
              onUpdateBoxes={updateBoxes}
              onAddFieldOnCanvas={handleAddFieldOnCanvas}
            />
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="p-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
                <div className="font-semibold text-sm text-[#333333]">
                  PSSP Row & Column Flow ({widgets.filter((w) => w.row_num >= 0).length} fields)
                </div>
              </div>

              {widgets.filter((w) => w.row_num >= 0).length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  No fields yet. Click <strong>Add Field</strong> or <strong>Add Data Item</strong> to start building your form.
                </div>
              ) : (
                <div className="p-3 space-y-2.5 max-h-[680px] overflow-y-auto bg-slate-50/40">
                  {(() => {
                    const rowMap = new Map<number, { w: CustomFormTypeWidget; idx: number }[]>();
                    widgets.forEach((w, idx) => {
                      if (w.row_num < 0) return;
                      const list = rowMap.get(w.row_num) || [];
                      list.push({ w, idx });
                      rowMap.set(w.row_num, list);
                    });
                    const sortedRows = Array.from(rowMap.entries()).sort((a, b) => a[0] - b[0]);
                    return sortedRows.map(([rowNum, items]) => {
                      items.sort((a, b) => a.w.col_num - b.w.col_num);
                      return (
                        <div
                          key={rowNum}
                          className="bg-white rounded-lg border border-slate-200 p-2.5 space-y-2"
                        >
                          <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
                            <span className="font-semibold uppercase tracking-wide">
                              Row {rowNum + 1} ({items.length} {items.length === 1 ? 'field' : 'fields'})
                            </span>
                            <button
                              onClick={() =>
                                handleAddWidget('zlineedit', `Field ${widgets.length + 1}`, {
                                  row_num: rowNum,
                                  col_num: items.length,
                                })
                              }
                              className="text-[#0A65E6] hover:underline font-medium"
                            >
                              + Add to Row {rowNum + 1}
                            </button>
                          </div>
                          <div
                            className="grid gap-2"
                            style={{
                              gridTemplateColumns: `repeat(${Math.min(items.length, 4)}, minmax(0, 1fr))`,
                            }}
                          >
                            {items.map(({ w, idx }) => {
                              const isSelected = w.custom_form_type_widgetsid === selectedId;
                              const wDef = PSSP_WIDGETS.find((x) => x.widget === w.widget);
                              return (
                                <div
                                  key={w.custom_form_type_widgetsid}
                                  onClick={() => setSelectedId(w.custom_form_type_widgetsid)}
                                  className={`p-2.5 rounded-lg border cursor-pointer transition flex flex-col justify-between gap-1.5 ${
                                    isSelected
                                      ? 'bg-blue-50/70 border-[#0A65E6] ring-1 ring-[#0A65E6]'
                                      : 'bg-slate-50/50 border-slate-200 hover:border-slate-300'
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-1">
                                    <span className="font-medium text-xs text-[#151515] leading-snug line-clamp-2">
                                      {w.label || '(Untitled)'}
                                      {w.required && <span className="text-[#ED591F] ml-0.5">*</span>}
                                    </span>
                                    <div
                                      className="flex items-center shrink-0"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <button
                                        onClick={() => handleMove(idx, -1)}
                                        disabled={idx === 0}
                                        className="p-0.5 text-slate-400 hover:text-slate-700 disabled:opacity-25"
                                        title="Move Up"
                                      >
                                        <ArrowUp className="w-3 h-3" />
                                      </button>
                                      <button
                                        onClick={() => handleMove(idx, 1)}
                                        disabled={idx === widgets.length - 1}
                                        className="p-0.5 text-slate-400 hover:text-slate-700 disabled:opacity-25"
                                        title="Move Down"
                                      >
                                        <ArrowDown className="w-3 h-3" />
                                      </button>
                                      <button
                                        onClick={() => handleDeleteWidget(w.custom_form_type_widgetsid)}
                                        className="p-0.5 text-slate-400 hover:text-red-600"
                                        title="Remove Field"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-1 text-[10px] text-slate-500">
                                    <code className="text-[#0A65E6] bg-blue-50 px-1 py-0.5 rounded font-semibold">
                                      {isPdf ? w.cftw_tag : `{${w.cftw_tag}}`}
                                    </code>
                                    <span className="px-1 py-0.5 rounded bg-slate-100 text-slate-600 truncate max-w-[110px]">
                                      {wDef?.label || w.widget}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Field Tags & Types / Inspector / Available Tags / JSON */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="flex border-b border-slate-200 bg-slate-50/70 text-[11px] font-medium">
            <button
              onClick={() => setRightTab('fields')}
              className={`flex-1 py-2.5 text-center border-b-2 transition inline-flex items-center justify-center gap-1 ${
                rightTab === 'fields'
                  ? 'border-[#0A65E6] text-[#0A65E6] bg-white'
                  : 'border-transparent text-slate-500 hover:text-[#333333]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" /> Field Tags & Types
            </button>
            <button
              onClick={() => setRightTab('inspector')}
              className={`flex-1 py-2.5 text-center border-b-2 transition ${
                rightTab === 'inspector'
                  ? 'border-[#0A65E6] text-[#0A65E6] bg-white'
                  : 'border-transparent text-slate-500 hover:text-[#333333]'
              }`}
            >
              Inspector
            </button>
            <button
              onClick={() => setRightTab('tags')}
              className={`flex-1 py-2.5 text-center border-b-2 transition inline-flex items-center justify-center gap-1 ${
                rightTab === 'tags'
                  ? 'border-[#0A65E6] text-[#0A65E6] bg-white'
                  : 'border-transparent text-slate-500 hover:text-[#333333]'
              }`}
            >
              <Tags className="w-3.5 h-3.5" /> Tags
            </button>
            <button
              onClick={() => setRightTab('json')}
              className={`flex-1 py-2.5 text-center border-b-2 transition inline-flex items-center justify-center gap-1 ${
                rightTab === 'json'
                  ? 'border-[#0A65E6] text-[#0A65E6] bg-white'
                  : 'border-transparent text-slate-500 hover:text-[#333333]'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" /> JSON
            </button>
          </div>

          <div className="p-3.5 max-h-[700px] overflow-y-auto">
            {rightTab === 'fields' && (
              <div className="space-y-2.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={fieldSearch}
                    onChange={(e) => setFieldSearch(e.target.value)}
                    placeholder="Filter fields by label, tag, or type..."
                    className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0A65E6]"
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  Rename any field label or tag and choose its Pro Suite field type. Click a row to highlight it on the preview.
                </p>
                {widgets.filter((w) => w.row_num >= 0).length === 0 ? (
                  <div className="text-xs text-slate-500 text-center py-8">
                    No fields yet. Click <strong>Place Field</strong> on the preview or <strong>Add Field</strong> above.
                  </div>
                ) : (
                  widgets
                    .filter((w) => {
                      if (w.row_num < 0) return false;
                      if (!fieldSearch.trim()) return true;
                      const q = fieldSearch.toLowerCase();
                      return (
                        w.label.toLowerCase().includes(q) ||
                        w.cftw_tag.toLowerCase().includes(q) ||
                        w.widget.toLowerCase().includes(q)
                      );
                    })
                    .map((w) => {
                      const isSelected = w.custom_form_type_widgetsid === selectedId;
                      return (
                        <div
                          key={w.custom_form_type_widgetsid}
                          onClick={() => setSelectedId(w.custom_form_type_widgetsid)}
                          className={`p-2.5 rounded-lg border transition space-y-2 cursor-pointer ${
                            isSelected
                              ? 'bg-blue-50/70 border-[#0A65E6] ring-1 ring-[#0A65E6]'
                              : 'bg-slate-50/40 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={w.label}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) =>
                                updateWidgetById(w.custom_form_type_widgetsid, { label: e.target.value })
                              }
                              placeholder="Field Label"
                              className="flex-1 px-2 py-1 text-xs font-medium bg-white border border-slate-300 rounded focus:outline-none focus:border-[#0A65E6]"
                            />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedId(w.custom_form_type_widgetsid);
                                setRightTab('inspector');
                              }}
                              title="Advanced settings & sub-tags"
                              className="px-2 py-1 text-[10px] font-medium bg-white border border-slate-200 hover:border-[#0A65E6] text-slate-600 hover:text-[#0A65E6] rounded"
                            >
                              Details
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteWidget(w.custom_form_type_widgetsid);
                              }}
                              title="Remove field"
                              className="p-1 text-slate-400 hover:text-red-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="grid grid-cols-12 gap-2">
                            <div className="col-span-5">
                              <label className="block text-[10px] text-slate-400 mb-0.5">
                                Field Tag {isPdf ? '(no {})' : '({tag})'}
                              </label>
                              <input
                                type="text"
                                value={w.cftw_tag}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) =>
                                  updateWidgetById(w.custom_form_type_widgetsid, {
                                    cftw_tag: isPdf
                                      ? e.target.value.replace(/[\[\]{}]/g, '')
                                      : e.target.value,
                                  })
                                }
                                className="w-full px-2 py-1 text-xs font-mono text-[#0A65E6] bg-white border border-slate-300 rounded focus:outline-none focus:border-[#0A65E6]"
                              />
                            </div>
                            <div className="col-span-7">
                              <label className="block text-[10px] text-slate-400 mb-0.5">
                                Field Type
                              </label>
                              <select
                                value={w.widget}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => {
                                  const def = PSSP_WIDGETS.find((x) => x.widget === e.target.value);
                                  updateWidgetById(w.custom_form_type_widgetsid, {
                                    widget: e.target.value,
                                    additional_widget_info:
                                      def?.defaultAdditionalInfo ?? w.additional_widget_info,
                                    widget_subtype: def?.defaultSubtype ?? null,
                                  });
                                }}
                                className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded focus:outline-none focus:border-[#0A65E6]"
                              >
                                {PSSP_WIDGETS.map((opt) => (
                                  <option key={opt.widget} value={opt.widget}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        </div>
                      );
                    })
                )}
              </div>
            )}

            {rightTab === 'inspector' && (
              <>
                {!selectedWidget ? (
                  <div className="text-sm text-slate-500 py-8 text-center">
                    Select a field on the left to configure its PSSP properties and tag mapping.
                  </div>
                ) : (
                  <div className="space-y-4 text-xs">
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Field Label</label>
                      <input
                        type="text"
                        value={selectedWidget.label}
                        onChange={(e) => handleUpdateSelected({ label: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-medium text-slate-700 mb-1">
                          Field Tag ({isPdf ? 'no brackets' : 'used as {tag}'})
                        </label>
                        <input
                          type="text"
                          value={selectedWidget.cftw_tag}
                          onChange={(e) =>
                            handleUpdateSelected({
                              cftw_tag: isPdf ? e.target.value.replace(/[\[\]{}]/g, '') : e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-sm"
                        />
                      </div>
                      <div>
                        <label className="block font-medium text-slate-700 mb-1">Label Position</label>
                        <select
                          value={selectedWidget.label_position}
                          onChange={(e) =>
                            handleUpdateSelected({ label_position: e.target.value as LabelPosition })
                          }
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm"
                        >
                          <option value="above">Above</option>
                          <option value="beside">Beside</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block font-medium text-slate-700 mb-1">PSSP Widget Type</label>
                      <select
                        value={selectedWidget.widget}
                        onChange={(e) => {
                          const def = PSSP_WIDGETS.find((x) => x.widget === e.target.value);
                          handleUpdateSelected({
                            widget: e.target.value,
                            additional_widget_info: def?.defaultAdditionalInfo ?? selectedWidget.additional_widget_info,
                            widget_subtype: def?.defaultSubtype ?? null,
                          });
                        }}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm"
                      >
                        {PSSP_WIDGETS.map((w) => (
                          <option key={w.widget} value={w.widget}>
                            [{w.category}] {w.label} ({w.widget})
                          </option>
                        ))}
                      </select>
                    </div>

                    {getSubtagsForWidget(selectedWidget.widget).length > 0 && (() => {
                      const subtags = getSubtagsForWidget(selectedWidget.widget);
                      const rawTag = selectedWidget.cftw_tag || '';
                      const dotIdx = rawTag.indexOf('.');
                      const baseTag = dotIdx >= 0 ? rawTag.slice(0, dotIdx) : rawTag;
                      const currentSubtag = dotIdx >= 0 ? rawTag.slice(dotIdx + 1) : '';
                      return (
                        <div>
                          <label className="block font-medium text-slate-700 mb-1">
                            Field Subtype / Sub-Tag
                          </label>
                          <select
                            value={currentSubtag}
                            onChange={(e) => {
                              const sub = e.target.value;
                              const nextTag = sub ? `${baseTag || '1'}.${sub}` : baseTag;
                              handleUpdateSelected({ cftw_tag: nextTag });
                            }}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm"
                          >
                            <option value="">-- Default / Full Field ({baseTag || 'tag'}) --</option>
                            {subtags.map((st) => (
                              <option key={st.subtag} value={st.subtag}>
                                {st.label} (.{st.subtag})
                              </option>
                            ))}
                          </select>
                          <p className="text-[11px] text-slate-500 mt-1">
                            Template tag:{' '}
                            <code className="font-mono text-indigo-700">
                              {formatTemplateTag(
                                currentSubtag ? `${baseTag || '1'}.${currentSubtag}` : baseTag,
                                record.templateFileType === 'pdf'
                              )}
                            </code>
                          </p>
                        </div>
                      );
                    })()}

                    {selectedWidget.widget === 'cbostandard' && (
                      <div>
                        <label className="block font-medium text-slate-700 mb-1">
                          Pro Suite Standard List
                        </label>
                        <select
                          value={
                            PSSP_STD_LISTS.find(
                              (l) => l.info === selectedWidget.additional_widget_info
                            )?.id || ''
                          }
                          onChange={(e) => {
                            const found = PSSP_STD_LISTS.find((l) => l.id === e.target.value);
                            if (found) {
                              handleUpdateSelected({
                                additional_widget_info: found.info,
                                cbo_name: found.cbo,
                                default_value: found.def ?? null,
                              });
                            }
                          }}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-xs"
                        >
                          <option value="">-- Select standard list --</option>
                          {PSSP_STD_LISTS.map((l) => (
                            <option key={l.id} value={l.id}>
                              {l.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {selectedWidget.widget === 'zlabel' && (
                      <div>
                        <label className="block font-medium text-slate-700 mb-1">
                          System Data Item Path
                        </label>
                        <select
                          value={selectedWidget.additional_widget_info || ''}
                          onChange={(e) => handleUpdateSelected({ additional_widget_info: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-xs mb-1.5"
                        >
                          <option value="">-- Pick common data item --</option>
                          {COMMON_DATA_ITEMS.map((di) => (
                            <option key={di.path} value={di.path}>
                              [{di.module}] {di.label} ({di.path})
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={selectedWidget.additional_widget_info || ''}
                          onChange={(e) => handleUpdateSelected({ additional_widget_info: e.target.value })}
                          placeholder="cases.case_cfs.casesid.incident_addressesid.fulladdress"
                          className="w-full px-3 py-1.5 border border-slate-300 rounded-lg font-mono text-xs"
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block font-medium text-slate-700 mb-1">Row #</label>
                        <input
                          type="number"
                          value={selectedWidget.row_num}
                          onChange={(e) => handleUpdateSelected({ row_num: Number(e.target.value) })}
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-medium text-slate-700 mb-1">Col #</label>
                        <input
                          type="number"
                          value={selectedWidget.col_num}
                          onChange={(e) => handleUpdateSelected({ col_num: Number(e.target.value) })}
                          className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-medium text-slate-700 mb-1">Printing Behavior</label>
                        <select
                          value={selectedWidget.printing_behaviors ?? 'print_desc'}
                          onChange={(e) =>
                            handleUpdateSelected({
                              printing_behaviors: e.target.value as PrintingBehavior,
                            })
                          }
                          className="w-full px-2 py-1.5 border border-slate-300 rounded-lg bg-white"
                        >
                          <option value="print_desc">Print Desc</option>
                          <option value="pdf_field_map">PDF Field Map</option>
                        </select>
                      </div>
                    </div>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedWidget.required}
                        onChange={(e) => handleUpdateSelected({ required: e.target.checked })}
                        className="rounded border-slate-300"
                      />
                      <span className="font-medium text-slate-700">Required Field</span>
                    </label>

                    {(record.templateFileType === 'pdf' || Boolean(record.previewImageBase64)) &&
                      selectedWidget.widget !== 'header' && (() => {
                        const placements = (record.fieldBoxes || [])
                          .map((b, idx) => ({ b, idx }))
                          .filter(({ b }) => b.widgetId === selectedWidget.custom_form_type_widgetsid);
                        return (
                          <div className="pt-3 border-t border-slate-200 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#333333]">
                                Template Placements ({placements.length})
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handlePlaceCopyOfSelected(
                                    placements[placements.length - 1]?.b.pageIndex ?? 0
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-blue-50 hover:bg-blue-100 text-[#0A65E6] rounded-md border border-blue-200"
                              >
                                <Plus className="w-3 h-3" /> Place Another Copy
                              </button>
                            </div>
                            <p className="text-[11px] text-slate-500">
                              All placements below reuse this same data field and tag (
                              <code className="font-mono">{selectedWidget.cftw_tag}</code>) so users only enter it once.
                            </p>
                            {placements.length > 0 && (
                              <div className="space-y-1">
                                {placements.map(({ b, idx }, n) => (
                                  <div
                                    key={idx}
                                    className="flex items-center justify-between gap-1.5 text-[11px] bg-slate-50 border border-slate-200 rounded px-2 py-1"
                                  >
                                    <span className="text-slate-700 truncate">
                                      #{n + 1} · P{b.pageIndex + 1}
                                      {b.subtag ? (
                                        <code className="ml-1 text-[#0A65E6] font-mono">.{b.subtag}</code>
                                      ) : null}
                                    </span>
                                    <div className="flex items-center gap-1 shrink-0">
                                      <input
                                        type="text"
                                        value={b.subtag || ''}
                                        placeholder="subtag"
                                        title="Optional sub-tag for this box (e.g. dob, first_last_name, time)"
                                        onChange={(e) => {
                                          const val = e.target.value.trim();
                                          updateBoxes(
                                            (record.fieldBoxes || []).map((box, i) =>
                                              i === idx ? { ...box, subtag: val || undefined } : box
                                            )
                                          );
                                        }}
                                        className="w-20 px-1 py-0.5 border border-slate-300 rounded bg-white font-mono text-[10px]"
                                      />
                                      <label className="text-slate-500">
                                        Pg
                                        <input
                                          type="number"
                                          min={1}
                                          value={b.pageIndex + 1}
                                          onChange={(e) => {
                                            const nextPg = Math.max(0, (Number(e.target.value) || 1) - 1);
                                            updateBoxes(
                                              (record.fieldBoxes || []).map((box, i) =>
                                                i === idx ? { ...box, pageIndex: nextPg } : box
                                              )
                                            );
                                          }}
                                          className="w-9 ml-1 px-1 py-0.5 border border-slate-300 rounded bg-white text-center"
                                        />
                                      </label>
                                      {placements.length > 1 && (
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveSingleBox(idx)}
                                          title="Remove this placement only"
                                          className="text-slate-400 hover:text-red-600 p-0.5"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Link / merge this field into an existing field so both boxes reuse one data field */}
                            <div className="pt-2">
                              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                Reuse Existing Field Instead (Merge Into)
                              </label>
                              <select
                                value=""
                                onChange={(e) => {
                                  const targetId = Number(e.target.value);
                                  if (targetId) handleMergeSelectedInto(targetId);
                                }}
                                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                              >
                                <option value="">-- Keep as its own field --</option>
                                {widgets
                                  .filter(
                                    (w) =>
                                      w.row_num >= 0 &&
                                      w.widget !== 'header' &&
                                      w.custom_form_type_widgetsid !== selectedWidget.custom_form_type_widgetsid
                                  )
                                  .map((w) => (
                                    <option key={w.custom_form_type_widgetsid} value={w.custom_form_type_widgetsid}>
                                      [{w.cftw_tag}] {w.label}
                                    </option>
                                  ))}
                              </select>
                            </div>
                          </div>
                        );
                      })()}

                    {/* PDF Field Mappings (Dropdown -> Checkbox) */}
                    {(selectedWidget.printing_behaviors === 'pdf_field_map' ||
                      selectedWidget.widget === 'cbocustom' ||
                      selectedWidget.widget === 'cbostandard') && (
                      <div className="pt-3 border-t border-slate-200 space-y-2">
                        <div className="font-semibold text-[#333333]">
                          PDF Field Mappings / Dropdown Options
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Map dropdown values to PDF checkbox field names (saved in{' '}
                          <code>custom_form_field_mappings</code>).
                        </p>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={newMapKey}
                            onChange={(e) => setNewMapKey(e.target.value)}
                            placeholder="Dropdown value"
                            className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-lg"
                          />
                          <input
                            type="text"
                            value={newMapVal}
                            onChange={(e) => setNewMapVal(e.target.value)}
                            placeholder="PDF field tag"
                            className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono"
                          />
                          <button
                            onClick={addMappingEntry}
                            className="px-3 py-1.5 bg-[#333333] text-white rounded-lg hover:bg-slate-700"
                          >
                            Add
                          </button>
                        </div>
                        {selectedMapping && Object.keys(selectedMapping.field_mappings).length > 0 && (
                          <div className="space-y-1 max-h-40 overflow-y-auto pt-1">
                            {Object.entries(selectedMapping.field_mappings).map(([k, v]) => (
                              <div
                                key={k}
                                className="flex items-center justify-between bg-slate-50 px-2.5 py-1.5 rounded border border-slate-200"
                              >
                                <span className="truncate">
                                  <strong>{k}</strong> → <code className="text-[#0A65E6]">{v}</code>
                                </span>
                                <button
                                  onClick={() => removeMappingEntry(k)}
                                  className="text-slate-400 hover:text-red-600 ml-2"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Parent -> Child Sub-Tag Bindings (e.g. {1.dob}, {1.age} / 1.dob, 1.age) */}
                    {getSubtagsForWidget(selectedWidget.widget).length > 0 && (
                      <div className="pt-3 border-t border-slate-200 space-y-2">
                        <div className="font-semibold text-[#333333]">
                          Parent → Child Sub-Tags ({formatTemplateTag(selectedWidget.cftw_tag, isPdf, 'subtag')})
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Bind template fields or labels to child attributes of this parent field so officers only enter the record once.
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {getSubtagsForWidget(selectedWidget.widget).slice(0, 8).map((st) => {
                            const formatted = formatTemplateTag(selectedWidget.cftw_tag, isPdf, st.subtag);
                            return (
                              <button
                                key={st.subtag}
                                type="button"
                                onClick={() => copyFormattedTag(`${selectedWidget.cftw_tag}.${st.subtag}`)}
                                title={`Copy ${formatted} (${st.label})`}
                                className="px-1.5 py-0.5 rounded bg-blue-50 hover:bg-blue-100 text-[#0A65E6] font-mono text-[10px] border border-blue-200"
                              >
                                {formatted}
                              </button>
                            );
                          })}
                        </div>
                        <div className="flex gap-1.5 pt-1">
                          <input
                            type="text"
                            value={newBindingField}
                            onChange={(e) => setNewBindingField(e.target.value)}
                            placeholder={isPdf ? 'PDF field name (e.g. owner_dob)' : 'Word label (e.g. Date of Birth)'}
                            className="flex-1 px-2 py-1.5 border border-slate-300 rounded-lg text-xs"
                          />
                          <select
                            value={newBindingSubtag}
                            onChange={(e) => setNewBindingSubtag(e.target.value)}
                            className="px-2 py-1.5 border border-slate-300 rounded-lg bg-white text-xs"
                          >
                            <option value="">Sub-tag...</option>
                            {getSubtagsForWidget(selectedWidget.widget).map((st) => (
                              <option key={st.subtag} value={st.subtag}>
                                .{st.subtag} ({st.label})
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              if (!newBindingField.trim() || !newBindingSubtag) return;
                              const fullTag = `${selectedWidget.cftw_tag}.${newBindingSubtag}`;
                              onChange({
                                ...record,
                                templateSubtagBindings: {
                                  ...(record.templateSubtagBindings || {}),
                                  [newBindingField.trim()]: fullTag,
                                },
                                updatedAt: new Date().toISOString(),
                              });
                              setNewBindingField('');
                              setNewBindingSubtag('');
                            }}
                            className="px-2.5 py-1.5 bg-[#0A65E6] text-white rounded-lg hover:bg-[#0852BD] text-xs font-medium"
                          >
                            Bind
                          </button>
                        </div>
                        {record.templateSubtagBindings &&
                          Object.entries(record.templateSubtagBindings).filter(([, v]) =>
                            v.startsWith(`${selectedWidget.cftw_tag}.`)
                          ).length > 0 && (
                            <div className="space-y-1 pt-1">
                              {Object.entries(record.templateSubtagBindings)
                                .filter(([, v]) => v.startsWith(`${selectedWidget.cftw_tag}.`))
                                .map(([srcKey, fullTag]) => (
                                  <div
                                    key={srcKey}
                                    className="flex items-center justify-between bg-blue-50/50 px-2.5 py-1.5 rounded border border-blue-200"
                                  >
                                    <span className="truncate">
                                      <strong>{srcKey}</strong> →{' '}
                                      <code className="text-[#0A65E6]">
                                        {isPdf ? fullTag : `{${fullTag}}`}
                                      </code>
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = { ...(record.templateSubtagBindings || {}) };
                                        delete next[srcKey];
                                        onChange({ ...record, templateSubtagBindings: next });
                                      }}
                                      className="text-slate-400 hover:text-red-600 ml-2"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ))}
                            </div>
                          )}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {rightTab === 'tags' && (
              <div className="space-y-2 text-xs">
                <p className="text-slate-500 mb-3">
                  Click any tag or child sub-tag to copy it in the exact format for your{' '}
                  <strong>{isPdf ? 'PDF (no brackets)' : 'Word / Excel ({tag})'}</strong> template.
                </p>
                {widgets
                  .filter((w) => w.row_num >= 0 && w.widget !== 'header')
                  .map((w) => {
                    const subtags = getSubtagsForWidget(w.widget);
                    return (
                      <div
                        key={w.custom_form_type_widgetsid}
                        className="rounded-lg border border-slate-200 overflow-hidden"
                      >
                        <div
                          onClick={() => copyFormattedTag(w.cftw_tag)}
                          className="flex items-center justify-between px-3 py-2 hover:bg-blue-50 cursor-pointer"
                        >
                          <span className="text-[#333333] font-medium truncate">{w.label}</span>
                          <span className="inline-flex items-center gap-1.5 font-mono text-[#0A65E6] shrink-0">
                            {isPdf ? w.cftw_tag : `{${w.cftw_tag}}`}
                            {copiedTag === w.cftw_tag ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-slate-400" />
                            )}
                          </span>
                        </div>
                        {subtags.length > 0 && (
                          <div className="bg-slate-50 px-3 py-2 border-t border-slate-100 flex flex-wrap gap-1.5">
                            {subtags.map((st) => {
                              const full = `${w.cftw_tag}.${st.subtag}`;
                              const display = isPdf ? full : `{${full}}`;
                              return (
                                <button
                                  key={st.subtag}
                                  type="button"
                                  onClick={() => copyFormattedTag(full)}
                                  title={`${st.label}. click to copy ${display}`}
                                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-mono text-[10px] border transition ${
                                    copiedTag === full
                                      ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                                      : 'bg-white border-slate-200 text-slate-700 hover:border-[#0A65E6] hover:text-[#0A65E6]'
                                  }`}
                                >
                                  {display}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            )}

            {rightTab === 'json' && (
              <pre className="text-[11px] font-mono bg-[#151515] text-slate-100 p-3 rounded-lg overflow-x-auto max-h-[560px]">
                {JSON.stringify(dataJson, null, 2)}
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
