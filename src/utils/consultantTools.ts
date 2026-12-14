import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';
import type { PSSPDataJson, SavedFormRecord, TemplateFileType } from '../types/pssp';
import { PSSP_WIDGETS, sanitizeTag } from '../data/psspCatalog';
import { base64ToUint8Array, buildPSSPZip, parsePSSPZip } from './parsers';

export interface CloneWarning {
  severity: 'warn' | 'info';
  message: string;
}

export interface CloneResult {
  blob: Blob;
  fileName: string;
  updatedDataJson: PSSPDataJson;
  warnings: CloneWarning[];
}

/**
 * Clone an existing PSSP .zip export for another agency.
 * Updates form name, internal tag, form_title default_value, and custom module logscreen_definition IDs,
 * and flags source-agency data that must be verified or re-linked after import.
 */
export async function clonePSSPExport(
  file: File,
  newAgencyName: string,
  newFormName: string,
  clearSourceMappings = true
): Promise<CloneResult> {
  const { dataJson, templateFileName, templateBase64 } = await parsePSSPZip(file);
  const cloned: PSSPDataJson = structuredClone(dataJson);
  const warnings: CloneWarning[] = [];

  const oldTag = cloned.custom_form_type.tag || '';
  const isCustomModule = cloned.custom_form_type.record_type === 'custom_modules';
  const baseSlug = sanitizeTag(newFormName);
  const newTag = isCustomModule ? `_custom_${baseSlug}` : baseSlug;

  cloned.schema_version = '219';
  cloned.custom_form_type.name = newFormName.trim();
  cloned.custom_form_type.tag = newTag;

  // Update form_title widget default_value
  const formTitleWidget = cloned.custom_form_type_widgets.find(
    (w) => w.cftw_tag === 'form_title' || w.row_num === -1
  );
  if (formTitleWidget) {
    formTitleWidget.default_value = newFormName.trim();
  }

  // Update custom module logscreen_definition XML field prefixes
  if (isCustomModule && cloned.custom_form_type.logscreen_definition && oldTag) {
    cloned.custom_form_type.logscreen_definition =
      cloned.custom_form_type.logscreen_definition.split(`${oldTag}.`).join(`${newTag}.`);
  }

  // Flag source-agency items that do not automatically transfer cleanly
  const customLists = cloned.custom_form_type_widgets.filter((w) => w.widget === 'cbocustom');
  if (customLists.length > 0) {
    warnings.push({
      severity: 'warn',
      message: `${customLists.length} custom dropdown list(s) (${customLists.map((w) => w.cbo_name || w.label).join(', ')}) must exist in the target agency database or be recreated after import.`,
    });
  }

  const personnelGroups = cloned.custom_form_type_widgets.filter(
    (w) => w.widget === 'cbopersonnel' && w.additional_widget_info?.includes('personnel_group')
  );
  if (personnelGroups.length > 0) {
    warnings.push({
      severity: 'warn',
      message: `${personnelGroups.length} personnel dropdown(s) reference a source-agency personnel group ID. Re-select the target agency's personnel group after import.`,
    });
  }

  const sequences = cloned.custom_form_type_widgets.filter((w) => w.sys_record_sequencesid !== null);
  if (sequences.length > 0) {
    warnings.push({
      severity: 'warn',
      message: `${sequences.length} sequence field(s) reference a source-agency sequence ID. Re-link sequences in System Admin after import.`,
    });
  }

  if (cloned.custom_form_field_mappings.length > 0) {
    if (clearSourceMappings) {
      warnings.push({
        severity: 'info',
        message: `Cleared ${cloned.custom_form_field_mappings.length} source-agency field mapping set(s) so source codes do not leak into the target agency.`,
      });
      cloned.custom_form_field_mappings = [];
    } else {
      warnings.push({
        severity: 'warn',
        message: `Kept ${cloned.custom_form_field_mappings.length} source-agency field mapping set(s). Verify all codes match the target agency.`,
      });
    }
  }

  const blob = await buildPSSPZip(cloned, templateFileName, templateBase64, false);
  const safeAgency = newAgencyName.trim().replace(/[^a-z0-9 _-]+/gi, '').trim();
  const safeForm = newFormName.trim().replace(/[^a-z0-9 _-]+/gi, '').trim();
  const fileName = safeAgency ? `${safeAgency} - ${safeForm}.zip` : `${safeForm}.zip`;

  return { blob, fileName, updatedDataJson: cloned, warnings };
}

export interface ExportCheckReport {
  formName: string;
  recordType: string;
  schemaVersion: string;
  schemaOk: boolean;
  hasFormTitle: boolean;
  templateFileName: string | null;
  templateFileType: TemplateFileType;
  widgetCount: number;
  templateTagCount: number;
  matchedTags: string[];
  missingInTemplate: string[];
  orphanInTemplate: string[];
  pdfBracketErrors: string[];
  duplicateTags: string[];
}

/**
 * Audit any PSSP .zip export: compare data.json widget tags against the attached
 * .docx, .xlsx, or .pdf template and report mismatches or schema issues.
 */
export async function checkPSSPExport(file: File): Promise<ExportCheckReport> {
  const { dataJson, templateFileName, templateFileType, templateBase64 } = await parsePSSPZip(file);

  const schemaVersion = String(dataJson.schema_version ?? '');
  const schemaOk = typeof dataJson.schema_version === 'string' && schemaVersion === '219';
  const hasFormTitle = dataJson.custom_form_type_widgets.some(
    (w) => w.cftw_tag === 'form_title' || w.row_num === -1
  );

  const activeWidgets = dataJson.custom_form_type_widgets.filter(
    (w) => w.row_num >= 0 && w.widget !== 'header'
  );

  const seen = new Set<string>();
  const duplicateTags: string[] = [];
  const widgetTags: string[] = [];
  for (const w of activeWidgets) {
    if (seen.has(w.cftw_tag)) duplicateTags.push(w.cftw_tag);
    seen.add(w.cftw_tag);
    widgetTags.push(w.cftw_tag);
  }

  const templateTags = new Set<string>();
  const pdfBracketErrors: string[] = [];

  if (templateBase64 && templateFileType === 'pdf') {
    const pdfDoc = await PDFDocument.load(base64ToUint8Array(templateBase64), { ignoreEncryption: true });
    for (const f of pdfDoc.getForm().getFields()) {
      const name = f.getName();
      if (/[\[\]{}]/.test(name)) pdfBracketErrors.push(name);
      templateTags.add(name);
    }
  } else if (templateBase64 && templateFileType === 'docx') {
    const z = await JSZip.loadAsync(base64ToUint8Array(templateBase64));
    const xml = (await z.file('word/document.xml')?.async('string')) || '';
    const text = xml.replace(/<[^>]+>/g, '');
    const matches = text.matchAll(/\{([^{}]+)\}/g);
    for (const m of matches) templateTags.add(m[1].trim());
  } else if (templateBase64 && templateFileType === 'xlsx') {
    const z = await JSZip.loadAsync(base64ToUint8Array(templateBase64));
    const xml = (await z.file('xl/sharedStrings.xml')?.async('string')) || '';
    const matches = xml.matchAll(/\{([^{}]+)\}/g);
    for (const m of matches) templateTags.add(m[1].trim());
  }

  const matchedTags: string[] = [];
  const missingInTemplate: string[] = [];
  const orphanInTemplate: string[] = [];

  // Match either exact tag or parent prefix (e.g. "13" matches "13.name" and "13.address")
  for (const wt of widgetTags) {
    const hasExact = templateTags.has(wt);
    const hasChild = Array.from(templateTags).some((t) => t.startsWith(`${wt}.`));
    if (hasExact || hasChild) {
      matchedTags.push(wt);
    } else if (templateBase64) {
      missingInTemplate.push(wt);
    }
  }

  for (const tt of templateTags) {
    const parent = tt.includes('.') ? tt.slice(0, tt.indexOf('.')) : tt;
    if (!seen.has(tt) && !seen.has(parent) && tt !== 'form_title') {
      orphanInTemplate.push(tt);
    }
  }

  return {
    formName: dataJson.custom_form_type.name,
    recordType: dataJson.custom_form_type.record_type,
    schemaVersion,
    schemaOk,
    hasFormTitle,
    templateFileName,
    templateFileType,
    widgetCount: activeWidgets.length,
    templateTagCount: templateTags.size,
    matchedTags,
    missingInTemplate,
    orphanInTemplate,
    pdfBracketErrors,
    duplicateTags,
  };
}

/**
 * Generate a consultant Build Sheet (Markdown) to deliver alongside the PSSP .zip.
 */
export function generateBuildSheetMarkdown(record: SavedFormRecord): string {
  const isPdf = record.templateFileType === 'pdf';
  const widgets = record.dataJson.custom_form_type_widgets.filter((w) => w.row_num >= 0);

  const lines: string[] = [
    `# Build Sheet: ${record.name}`,
    '',
    `- **Module:** ${record.moduleName} (${record.formTypeLabel})`,
    `- **Record Type:** \`${record.dataJson.custom_form_type.record_type}\``,
    `- **Schema Version:** \`${record.dataJson.schema_version}\``,
    `- **Template:** ${record.templateFileName || 'None (screen form only)'}`,
    `- **Tag Syntax:** ${isPdf ? 'PDF (no curly brackets)' : 'Word / Excel ({tag})'}`,
    `- **Generated:** ${new Date().toLocaleString()}`,
    '',
    '## Field Summary',
    '',
    '| Row | Col | Label | Field Type | Tag | Required |',
    '|---|---|---|---|---|---|',
  ];

  for (const w of widgets) {
    const def = PSSP_WIDGETS.find((x) => x.widget === w.widget);
    const tagDisplay = w.widget === 'header' ? '—' : isPdf ? w.cftw_tag : `{${w.cftw_tag}}`;
    lines.push(
      `| ${w.row_num + 1} | ${w.col_num + 1} | ${w.label} | ${def?.label || w.widget} (\`${w.widget}\`) | \`${tagDisplay}\` | ${w.required ? 'Yes' : 'No'} |`
    );
  }

  lines.push(
    '',
    '## After-Import Checklist (Public Safety Suite Pro)',
    '',
    `1. Open **System Admin → ${record.moduleName} → Custom Forms** and click **Import Custom Form**.`,
    '2. Enter the **Form Name**, select **Agencies Allowed to Create Forms**, and click **Ok**.',
    '3. Open the imported form and click **List Available Tags** to confirm all template tags register in black text.',
    '4. Verify any **Custom Dropdown Lists**, **Personnel Groups**, or **System Data Items** are linked to the agency database.',
    '5. Test creating, filling, and printing a sample record before releasing to officers.'
  );

  return lines.join('\n');
}
