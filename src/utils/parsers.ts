import JSZip from 'jszip';
import { PDFDocument, PDFCheckBox, PDFDict, PDFDropdown, PDFName, PDFRadioGroup, PDFString, PDFTextField } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type {
  CustomFormTypeWidget,
  ExtractedFieldSuggestion,
  FieldOverlayBox,
  PSSPDataJson,
  TemplateFileType,
} from '../types/pssp';

if (typeof window !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Parse an existing PSSP .zip export containing data.json and an optional .docx or .pdf template.
 */
export async function parsePSSPZip(file: File): Promise<{
  dataJson: PSSPDataJson;
  templateFileName: string | null;
  templateFileType: TemplateFileType;
  templateBase64: string | null;
}> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const dataFile = zip.file('data.json');
  if (!dataFile) {
    throw new Error('This ZIP archive does not contain a data.json file.');
  }
  const dataJson = JSON.parse(await dataFile.async('string')) as PSSPDataJson;

  let templateFileName: string | null = null;
  let templateFileType: TemplateFileType = null;
  let templateBase64: string | null = null;

  for (const [name, entry] of Object.entries(zip.files)) {
    if (entry.dir || name === 'data.json') continue;
    const lower = name.toLowerCase();
    if (lower.endsWith('.docx')) {
      templateFileName = name;
      templateFileType = 'docx';
      const buf = await entry.async('arraybuffer');
      templateBase64 = arrayBufferToBase64(buf);
      break;
    }
    if (lower.endsWith('.doc')) {
      templateFileName = name;
      templateFileType = 'doc';
      const buf = await entry.async('arraybuffer');
      templateBase64 = arrayBufferToBase64(buf);
      break;
    }
    if (lower.endsWith('.pdf')) {
      templateFileName = name;
      templateFileType = 'pdf';
      const buf = await entry.async('arraybuffer');
      templateBase64 = arrayBufferToBase64(buf);
      break;
    }
  }

  return { dataJson, templateFileName, templateFileType, templateBase64 };
}

/**
 * Guess the best PSSP widget type from a field label.
 */
export function inferWidgetFromLabel(label: string): string {
  const l = label.toLowerCase();
  if (/\b(signature|signed by)\b/.test(l)) return 'signaturewidget';
  if (/\b(date\s*(&|and|\/)?\s*time|datetime|notified)\b/.test(l)) return 'zdatetimeedit';
  if (/\b(date|dob|birth\s*date)\b/.test(l)) return 'zdateedit';
  if (/\b(officer|supervisor|pilot|observer|deputy|detective|sergeant|personnel)\b/.test(l)) return 'cbopersonnel';
  if (/\b(address|location|street)\b/.test(l)) return 'zaddresswidget';
  if (/\b(narrative|comments|remarks|description|summary|notes|details)\b/.test(l)) return 'ztextedit';
  if (/\b(amount|cost|value|fee|fine|bond|dollar|\$)\b/.test(l)) return 'zmoneyedit';
  if (/\b(count|number of|rounds|quantity|qty|age)\b/.test(l)) return 'zspinbox';
  if (/\b(defendant|suspect|victim|witness|complainant|name)\b/.test(l)) return 'znamewidgetpersonbusiness';
  if (/\b(case\s*#|case\s*number|incident\s*#|cfs\s*#)\b/.test(l)) return 'zlineedit';
  if (/\b(yes\/no|located|damage|arrested|injured|weapon)\b/.test(l)) return 'yesnocbo';
  return 'zlineedit';
}

/**
 * Parse a .docx Word document to extract existing {tag} placeholders and detect untagged "Label:" fields.
 */
export async function parseDocxTemplate(file: File): Promise<{
  base64: string;
  existingTags: string[];
  suggestedFields: ExtractedFieldSuggestion[];
  plainTextPreview: string;
}> {
  const buf = await file.arrayBuffer();
  const base64 = arrayBufferToBase64(buf);
  const zip = await JSZip.loadAsync(buf);
  const docXmlFile = zip.file('word/document.xml');
  if (!docXmlFile) {
    throw new Error('Invalid .docx file: missing word/document.xml');
  }
  const xml = await docXmlFile.async('string');

  // Extract paragraph text cleanly
  const paragraphs: string[] = [];
  const pMatches = xml.match(/<w:p[\s>][\s\S]*?<\/w:p>/g) || [];
  for (const p of pMatches) {
    const texts = Array.from(p.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g)).map((m) => m[1]);
    const joined = texts.join('').trim();
    if (joined) paragraphs.push(joined);
  }

  const plainTextPreview = paragraphs.join('\n');

  // Find existing {tag} placeholders
  const existingTags: string[] = [];
  const tagRegex = /\{([^{}]+)\}/g;
  let m: RegExpExecArray | null;
  while ((m = tagRegex.exec(plainTextPreview)) !== null) {
    const tag = m[1].trim();
    if (tag && !existingTags.includes(tag)) existingTags.push(tag);
  }

  const suggestedFields: ExtractedFieldSuggestion[] = [];
  const seenTags = new Set<string>();

  for (const line of paragraphs) {
    // Pattern 1: "Label: {tag}"
    const taggedMatch = line.match(/^([^:]{2,60}):\s*\{([^{}]+)\}/);
    if (taggedMatch) {
      const label = taggedMatch[1].trim();
      const tag = taggedMatch[2].trim();
      if (!seenTags.has(tag)) {
        seenTags.add(tag);
        suggestedFields.push({
          label,
          cftw_tag: tag,
          widget: inferWidgetFromLabel(label),
          required: false,
          label_position: 'beside',
        });
      }
      continue;
    }

    // Pattern 2: "Label:" or "Label: _____" (untagged field ready for injection)
    const labelMatches = Array.from(line.matchAll(/([A-Za-z][A-Za-z0-9 /#&()-]{1,45}):(?:\s*_+\s*|\s*$|\s{2,})/g));
    for (const lm of labelMatches) {
      const label = lm[1].trim();
      if (label.length < 2) continue;
      let seq = suggestedFields.length + 1;
      while (seenTags.has(String(seq))) seq += 1;
      const tag = String(seq);
      seenTags.add(tag);
      suggestedFields.push({
        label,
        cftw_tag: tag,
        widget: inferWidgetFromLabel(label),
        required: false,
        label_position: 'beside',
      });
    }
  }

  // Add any remaining existing tags not matched by Label: {tag}
  // If a tag uses dot notation (e.g. "1.dob" or "defendant.age"), collapse into its parent tag
  for (const rawTag of existingTags) {
    const dotIdx = rawTag.indexOf('.');
    const parentTag = dotIdx > 0 ? rawTag.slice(0, dotIdx) : rawTag;
    const subtag = dotIdx > 0 ? rawTag.slice(dotIdx + 1) : null;

    if (!seenTags.has(parentTag)) {
      seenTags.add(parentTag);
      const inferredFromSub =
        subtag && ['dob', 'age', 'id_ssn', 'id_oln', 'race', 'sex', 'first_middle_last_name', 'phones'].includes(subtag)
          ? 'znamewidgetpersonbusiness'
          : subtag && ['street', 'city', 'state', 'zip', 'fulladdress'].includes(subtag)
            ? 'zaddresswidget'
            : subtag && ['signature', 'date', 'datetime'].includes(subtag) && parentTag.toLowerCase().includes('sig')
              ? 'signaturewidget'
              : subtag && ['statute', 'offense'].includes(subtag)
                ? 'cborecorddata'
                : inferWidgetFromLabel(parentTag);

      suggestedFields.push({
        label: formatFieldLabel(parentTag),
        cftw_tag: parentTag,
        widget: inferredFromSub,
        required: false,
        label_position: 'above',
        childSubtagMap: subtag ? { [rawTag]: subtag } : undefined,
      });
    } else if (subtag) {
      const existing = suggestedFields.find((f) => f.cftw_tag === parentTag);
      if (existing) {
        existing.childSubtagMap = { ...(existing.childSubtagMap || {}), [rawTag]: subtag };
      }
    }
  }

  return { base64, existingTags, suggestedFields, plainTextPreview };
}

/**
 * Inject {cftw_tag} and {parent.subtag} placeholders into an uploaded .docx template next to matching field labels.
 */
export async function injectDocxTags(
  docxBase64: string,
  widgets: CustomFormTypeWidget[],
  templateSubtagBindings?: Record<string, string>
): Promise<{ updatedBase64: string; injectedCount: number }> {
  const zip = await JSZip.loadAsync(base64ToUint8Array(docxBase64));
  const docXmlFile = zip.file('word/document.xml');
  if (!docXmlFile) {
    return { updatedBase64: docxBase64, injectedCount: 0 };
  }

  let xml = await docXmlFile.async('string');
  let injectedCount = 0;

  // 1. Inject explicit parent.subtag bindings first (e.g. "Date of Birth" -> "{1.dob}")
  if (templateSubtagBindings) {
    for (const [labelKey, fullTag] of Object.entries(templateSubtagBindings)) {
      if (!labelKey.trim() || !fullTag.trim()) continue;
      const tagPlaceholder = `{${fullTag}}`;
      const escapedLabel = labelKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(<w:t[^>]*>[^<]*${escapedLabel}\\s*:?)(</w:t>)`, 'gi');
      let matched = false;
      xml = xml.replace(regex, (full, pre, post) => {
        if (pre.includes(tagPlaceholder)) return full;
        matched = true;
        return `${pre} ${tagPlaceholder}${post}`;
      });
      if (matched || xml.includes(tagPlaceholder)) injectedCount += 1;
    }
  }

  // 2. Inject top-level widget tags at every repeated occurrence of the label
  for (const w of widgets) {
    if (!w.cftw_tag || !w.label || w.widget === 'header' || w.row_num < 0) continue;
    const baseTag = w.cftw_tag.replace(/[\[\]{}]/g, '');
    const effectiveTag = w.widget === 'signaturewidget' && !baseTag.includes('.') ? `${baseTag}.signature` : baseTag;
    const tagPlaceholder = `{${effectiveTag}}`;

    const escapedLabel = w.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(<w:t[^>]*>[^<]*${escapedLabel}\\s*:?)(</w:t>)`, 'gi');
    let matched = false;
    xml = xml.replace(regex, (full, pre, post) => {
      if (pre.includes(tagPlaceholder)) return full;
      matched = true;
      return `${pre} ${tagPlaceholder}${post}`;
    });
    if (matched || xml.includes(tagPlaceholder)) injectedCount += 1;
  }

  zip.file('word/document.xml', xml);
  const outBuf = await zip.generateAsync({ type: 'arraybuffer' });
  return { updatedBase64: arrayBufferToBase64(outBuf), injectedCount };
}

const GENERIC_NON_REUSABLE_LABELS = new Set([
  'other',
  'other explain',
  'explain',
  'describe',
  'yes',
  'no',
  'none',
  'left',
  'right',
  'comments',
  'notes',
  'remarks',
  'signature',
  'date',
  'time',
  'name',
  'address',
  'city',
  'state',
  'zip',
  'phone',
  'telephone',
  'what',
  'when',
  'where',
  'how much',
  'rank',
  'title',
  'initial',
  'initials',
]);

/**
 * Returns a canonical key if a field label is specific enough to be safely reused
 * when it appears multiple times in the same report (e.g. Case Number, Subject Name,
 * Date of Arrest, VIN). Returns null for generic/ambiguous labels or checkboxes.
 */
export function getReusableFieldKey(label: string, widget: string): string | null {
  if (widget === 'header' || widget === 'yesnochk' || widget === 'yesnochk_altdisplay') {
    return null;
  }
  const normalized = label
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  if (normalized.length < 3) return null;
  if (GENERIC_NON_REUSABLE_LABELS.has(normalized)) return null;
  return normalized;
}

const ABBREV_MAP: Record<string, string> = {
  insp: 'Inspection',
  no: 'Number',
  num: 'Number',
  vin: 'VIN',
  dob: 'DOB',
  ssn: 'SSN',
  oln: 'OLN',
  dl: 'Driver License',
  id: 'ID',
  cfs: 'CFS',
  loc: 'Location',
  addr: 'Address',
  doc: 'Document',
  fed: 'Federal',
  dept: 'Department',
  qty: 'Quantity',
  desc: 'Description',
  tel: 'Telephone',
  ph: 'Phone',
  st: 'State',
  zip: 'ZIP',
  mso: 'MSO',
  mco: 'MCO',
};

const LOWER_WORDS = new Set(['of', 'to', 'and', 'or', 'the', 'in', 'on', 'at', 'for', 'by', 'a', 'an']);

/**
 * Convert raw PDF/DOCX field names (e.g. "insp_date", "case_no", "vin_loc_0")
 * into clean, professional Title Case labels.
 */
export function formatFieldLabel(raw: string): string {
  const spaced = raw
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();
  if (!spaced) return 'Untitled Field';

  return spaced
    .split(' ')
    .map((word, idx) => {
      const lower = word.toLowerCase();
      if (ABBREV_MAP[lower]) return ABBREV_MAP[lower];
      if (idx > 0 && LOWER_WORDS.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

const UPPER_ACRONYMS = new Set([
  'VIN', 'DOB', 'SSN', 'OLN', 'ID', 'CFS', 'ZIP', 'MSO', 'MCO', 'PDF', 'CAD', 'RMS', 'JMS', 'ORI', 'N/A', 'US',
]);

/**
 * Format printed PDF text (including ALL-CAPS labels like "VEHICLE IDENTIFICATION NUMBER (VIN)"
 * or "MSO / MCO") into clean Title Case while preserving acronyms and punctuation.
 */
export function formatPrintedLabel(raw: string): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';

  // If mixed case already (not ALL CAPS and not all lowercase), just normalize capitalization of first letter
  const hasLower = /[a-z]/.test(cleaned);
  const hasUpper = /[A-Z]/.test(cleaned);
  if (hasLower && hasUpper) {
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }

  return cleaned
    .split(' ')
    .map((token, idx) => {
      const m = token.match(/^([^A-Za-z0-9]*)([A-Za-z0-9/]+)([^A-Za-z0-9]*)$/);
      if (!m) return token;
      const [, pre, core, post] = m;
      const up = core.toUpperCase();
      if (UPPER_ACRONYMS.has(up)) return `${pre}${up}${post}`;
      const lo = core.toLowerCase();
      if (idx > 0 && LOWER_WORDS.has(lo)) return `${pre}${lo}${post}`;
      if (ABBREV_MAP[lo]) return `${pre}${ABBREV_MAP[lo]}${post}`;
      return `${pre}${lo.charAt(0).toUpperCase() + lo.slice(1)}${post}`;
    })
    .join(' ');
}

interface PdfTextSpan {
  pageIndex: number;
  x: number;
  y: number;
  h: number;
  text: string;
}

/**
 * Extract printed text spans with normalized (0..1) top-left visual coordinates from a PDF
 * using pdfjs-dist so fields and checkbox groups inherit their real printed labels.
 */
async function extractPdfTextSpans(buf: ArrayBuffer): Promise<PdfTextSpan[]> {
  try {
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf.slice(0)) });
    const pdf = await loadingTask.promise;
    const spans: PdfTextSpan[] = [];

    for (let p = 0; p < pdf.numPages; p++) {
      const page = await pdf.getPage(p + 1);
      const vp = page.getViewport({ scale: 1 });
      const tc = await page.getTextContent();

      // Collect raw items and merge adjacent fragments on the same line
      const raw: { x: number; y: number; h: number; str: string }[] = [];
      for (const item of tc.items as any[]) {
        if (!item.str || !item.str.trim()) continue;
        const [vx, vy] = vp.convertToViewportPoint(item.transform[4], item.transform[5]);
        raw.push({
          x: vx / vp.width,
          y: vy / vp.height,
          h: (item.height || 10) / vp.height,
          str: item.str.trim(),
        });
      }

      raw.sort((a, b) => (Math.abs(a.y - b.y) > 0.008 ? a.y - b.y : a.x - b.x));

      for (const r of raw) {
        const prev = spans[spans.length - 1];
        // Merge numbered section badge like "1" + "INSPECTION INFORMATION"
        if (
          prev &&
          prev.pageIndex === p &&
          Math.abs(prev.y - r.y) <= 0.008 &&
          r.x - prev.x < 0.055 &&
          /^\d{1,2}$/.test(prev.text)
        ) {
          prev.text = `${prev.text}. ${r.str}`;
          continue;
        }
        spans.push({ pageIndex: p, x: r.x, y: r.y, h: r.h, text: r.str });
      }
    }

    return spans;
  } catch {
    return [];
  }
}

function getCheckboxGroupPrefix(rawName: string): string | null {
  const m = rawName.match(/^(.+?)[_-]?\d+$/);
  return m ? m[1].toLowerCase() : null;
}

/**
 * Parse a PDF file to detect whether it is a fillable AcroForm PDF or a flat/scanned PDF.
 * Reads the printed PDF text layer via pdfjs-dist so every text field, checkbox option,
 * checkbox group label (e.g., "VIN Location" -> Dashboard, Door / Pillar, Frame...),
 * and section heading carries cleanly into both Custom Forms and Custom Modules.
 */
export async function parsePdfTemplate(file: File): Promise<{
  base64: string;
  pageCount: number;
  isFillable: boolean;
  suggestedFields: ExtractedFieldSuggestion[];
  templateSubtagBindings?: Record<string, string>;
}> {
  const buf = await file.arrayBuffer();
  const base64 = arrayBufferToBase64(buf);
  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const pages = pdfDoc.getPages();
  const pageCount = pages.length;
  const form = pdfDoc.getForm();
  const fields = form.getFields();

  // Extract printed text spans for real label & checkbox-group detection
  const textSpans = fields.length > 0 ? await extractPdfTextSpans(buf) : [];

  // Map each field to its page index and exact visual (CropBox + rotation) normalized 0..1 box
  const pageRefMap = new Map<any, number>();
  pages.forEach((p, idx) => pageRefMap.set(p.ref, idx));

  const toNormBox = (w: any, origIdx: number, fieldName: string, widgetIndex: number) => {
    const rect = w ? w.getRectangle() : { x: 40, y: 700 - origIdx * 24, width: 120, height: 18 };
    const pRef = w?.P();
    const pageIdx = pRef && pageRefMap.has(pRef) ? pageRefMap.get(pRef)! : 0;
    const page = pages[pageIdx] || pages[0];
    const crop = page.getCropBox() || page.getMediaBox();
    const rot = ((page.getRotation().angle % 360) + 360) % 360;

    const rx = rect.x - crop.x;
    const ry = rect.y - crop.y;
    const rw = rect.width;
    const rh = rect.height;

    let nx = 0;
    let ny = 0;
    let nw = 0;
    let nh = 0;

    if (rot === 90) {
      nx = ry / crop.height;
      ny = rx / crop.width;
      nw = rh / crop.height;
      nh = rw / crop.width;
    } else if (rot === 180) {
      nx = (crop.width - rx - rw) / crop.width;
      ny = ry / crop.height;
      nw = rw / crop.width;
      nh = rh / crop.height;
    } else if (rot === 270) {
      nx = (crop.height - ry - rh) / crop.height;
      ny = (crop.width - rx - rw) / crop.width;
      nw = rh / crop.height;
      nh = rw / crop.width;
    } else {
      nx = rx / crop.width;
      ny = (crop.height - ry - rh) / crop.height;
      nw = rw / crop.width;
      nh = rh / crop.height;
    }

    return {
      pageIndex: pageIdx,
      x: Math.max(0, Math.min(0.99, nx)),
      y: Math.max(0, Math.min(0.99, ny)),
      width: Math.max(0.01, Math.min(1, nw)),
      height: Math.max(0.01, Math.min(1, nh)),
      sourcePdfFieldName: fieldName,
      sourcePdfWidgetIndex: widgetIndex,
    };
  };

  const positioned = fields.map((field, origIdx) => {
    const fieldWidgets = field.acroField.getWidgets();
    const fieldName = field.getName();
    const allBoxes =
      fieldWidgets.length > 0
        ? fieldWidgets.map((w, wi) => toNormBox(w, origIdx, fieldName, wi))
        : [toNormBox(null, origIdx, fieldName, 0)];
    // Use the earliest (top-most, earliest-page) annotation as primary placement
    const sortedBoxes = [...allBoxes].sort((a, b) =>
      a.pageIndex !== b.pageIndex ? a.pageIndex - b.pageIndex : Math.abs(a.y - b.y) > 0.018 ? a.y - b.y : a.x - b.x
    );
    const normBox = sortedBoxes[0];
    const extraBoxes = sortedBoxes.slice(1);
    return { field, origIdx, pageIdx: normBox.pageIndex, x: normBox.x, y: normBox.y, normBox, extraBoxes };
  });

  // Sort top-to-bottom (page asc, visual y asc), then left-to-right (visual x asc)
  positioned.sort((a, b) => {
    if (a.pageIdx !== b.pageIdx) return a.pageIdx - b.pageIdx;
    if (Math.abs(a.y - b.y) > 0.018) return a.y - b.y;
    return a.x - b.x;
  });

  // Group into visual rows where fields share a horizontal band (within 1.8% of page height)
  const visualRows: typeof positioned[] = [];
  for (const item of positioned) {
    const lastRow = visualRows[visualRows.length - 1];
    if (
      lastRow &&
      lastRow[0].pageIdx === item.pageIdx &&
      Math.abs(lastRow[0].y - item.y) <= 0.018
    ) {
      lastRow.push(item);
    } else {
      visualRows.push([item]);
    }
  }

  const usedSpans = new Set<PdfTextSpan>();
  const findNearestAbove = (pageIndex: number, x: number, y: number, maxDy = 0.032): PdfTextSpan | null => {
    let best: PdfTextSpan | null = null;
    let bestScore = Infinity;
    for (const sp of textSpans) {
      if (sp.pageIndex !== pageIndex || usedSpans.has(sp)) continue;
      const dy = y - sp.y;
      if (dy < 0.001 || dy > maxDy) continue;
      const dx = Math.abs(sp.x - x);
      if (dx > 0.065) continue;
      const score = dy * 2 + dx;
      if (score < bestScore) {
        bestScore = score;
        best = sp;
      }
    }
    return best;
  };

  const findRightOption = (
    pageIndex: number,
    box: { x: number; y: number; width: number; height: number },
    maxX: number
  ): PdfTextSpan | null => {
    const midY = box.y + box.height * 0.85;
    let best: PdfTextSpan | null = null;
    let bestDx = Infinity;
    for (const sp of textSpans) {
      if (sp.pageIndex !== pageIndex || usedSpans.has(sp)) continue;
      if (Math.abs(sp.y - midY) > 0.016) continue;
      const dx = sp.x - (box.x + box.width);
      if (dx < -0.005 || dx > 0.06) continue;
      if (sp.x >= maxX - 0.005) continue;
      if (dx < bestDx) {
        bestDx = dx;
        best = sp;
      }
    }
    return best;
  };

  const findNearestLeft = (pageIdx: number, box: { x: number; y: number; height: number }) => {
    const centerY = box.y + box.height / 2;
    let best: (typeof textSpans)[0] | null = null;
    let bestDist = Infinity;
    for (const sp of textSpans) {
      if (sp.pageIndex !== pageIdx || usedSpans.has(sp)) continue;
      if (Math.abs(sp.y - centerY) > 0.022) continue;
      const dx = box.x - sp.x;
      if (dx <= 0.01 || dx > 0.35) continue;
      if (dx < bestDist) {
        bestDist = dx;
        best = sp;
      }
    }
    return best;
  };

  // Pre-scan for ProSuite parent.subtag PDF fields (e.g. subject.full_name, arrest_date.date, blood_drawer_signature.signature)
  const parentSubtagMap = new Map<string, Set<string>>();
  for (const f of fields) {
    const raw = f.getName();
    const dot = raw.indexOf('.');
    if (dot > 0 && dot < raw.length - 1) {
      const parent = raw.slice(0, dot).trim();
      const sub = raw.slice(dot + 1).trim().toLowerCase();
      if (!parentSubtagMap.has(parent)) parentSubtagMap.set(parent, new Set());
      parentSubtagMap.get(parent)!.add(sub);
    }
  }

  const inferParentWidgetFromSubtags = (parent: string, subs: Set<string>): string => {
    const pLow = parent.toLowerCase();
    if (subs.has('signature') || pLow.includes('sig')) return 'signaturewidget';
    if (subs.has('dob') || subs.has('full_name') || subs.has('first_last_name') || subs.has('eyecolor') || subs.has('haircolor') || subs.has('id_oln') || subs.has('id_ssn') || subs.has('race') || subs.has('sex')) {
      return 'znamewidgetpersonbusiness';
    }
    if (subs.has('vin') || subs.has('plate_#') || subs.has('plate_state') || subs.has('make') || subs.has('model')) {
      return 'zvehiclewidget';
    }
    if (subs.has('fulladdress') || (subs.has('street') && (subs.has('city') || subs.has('state') || subs.has('zip')))) {
      return 'zaddresswidget';
    }
    if (subs.has('date') || subs.has('time')) return 'zdatetimeedit';
    if (subs.has('badge') || subs.has('lastfirstname')) return 'cbopersonnel';
    return 'zlineedit';
  };

  const emittedParentSuggestions = new Map<string, ExtractedFieldSuggestion>();
  const templateSubtagBindings: Record<string, string> = {};

  const suggestedFields: ExtractedFieldSuggestion[] = [];
  const reusableByKey = new Map<string, ExtractedFieldSuggestion>();
  let seqTag = 1;
  let hdrCount = 1;
  let outRowNum = 0;

  for (let rIdx = 0; rIdx < visualRows.length; rIdx++) {
    const rowItems = visualRows[rIdx];
    rowItems.sort((a, b) => a.x - b.x);
    const pageIdx = rowItems[0].pageIdx;
    const rowY = rowItems[0].y;
    const prevRow = rIdx > 0 && visualRows[rIdx - 1][0].pageIdx === pageIdx ? visualRows[rIdx - 1] : null;
    const prevBottom = prevRow ? prevRow[0].normBox.y + prevRow[0].normBox.height : 0.12;

    // 1. Detect a section heading banner sitting cleanly above this row
    const sectionCandidates = textSpans.filter(
      (sp) =>
        sp.pageIndex === pageIdx &&
        !usedSpans.has(sp) &&
        sp.y > prevBottom + 0.006 &&
        sp.y < rowY - 0.018 &&
        sp.x <= 0.18 &&
        sp.text.length >= 4 &&
        sp.text.length <= 120 &&
        !sp.text.includes('|')
    );
    if (sectionCandidates.length > 0) {
      const sec = sectionCandidates[sectionCandidates.length - 1];
      usedSpans.add(sec);
      const cleanedHeading = sec.text.replace(/\s*\([^)]*check appropriate[^)]*\)\s*/i, '').trim();
      if (cleanedHeading.length >= 3) {
        suggestedFields.push({
          label: formatPrintedLabel(cleanedHeading),
          cftw_tag: `hdr_${hdrCount++}`,
          widget: 'header',
          required: false,
          label_position: 'above',
          row_num: outRowNum++,
          col_num: 0,
        });
      }
    }

    const allCheckboxes = rowItems.every((it) => it.field instanceof PDFCheckBox);

    // 2. If this row is checkboxes, partition into parent checkbox groups (e.g., VIN Location -> Dashboard, Door / Pillar...)
    if (allCheckboxes) {
      const groups: (typeof rowItems)[] = [];
      for (const it of rowItems) {
        const prefix = getCheckboxGroupPrefix(it.field.getName());
        const lastGrp = groups[groups.length - 1];
        const lastPrefix = lastGrp ? getCheckboxGroupPrefix(lastGrp[0].field.getName()) : null;
        const lastX = lastGrp ? lastGrp[lastGrp.length - 1].x : -1;

        if (lastGrp && ((prefix && prefix === lastPrefix) || (!prefix && it.x - lastX <= 0.18))) {
          lastGrp.push(it);
        } else {
          groups.push([it]);
        }
      }

      for (const grp of groups) {
        const firstBox = grp[0].normBox;
        const grpLabelSpan =
          findNearestAbove(pageIdx, firstBox.x, firstBox.y, 0.036) ||
          findNearestLeft(pageIdx, firstBox);
        let groupHeading: string | null = null;
        if (grpLabelSpan) {
          usedSpans.add(grpLabelSpan);
          groupHeading = formatPrintedLabel(grpLabelSpan.text);
        } else {
          const prefix = getCheckboxGroupPrefix(grp[0].field.getName());
          if (prefix) groupHeading = formatFieldLabel(prefix);
        }

        // Emit parent label as a header row directly above its checkboxes
        if (groupHeading) {
          suggestedFields.push({
            label: groupHeading,
            cftw_tag: `hdr_${hdrCount++}`,
            widget: 'header',
            required: false,
            label_position: 'above',
            row_num: outRowNum++,
            col_num: 0,
          });
        }

        // Emit each checkbox option on the row directly under its parent label
        const cbRow = outRowNum++;
        grp.forEach((item, colIdx) => {
          const rawName = item.field.getName();
          const nextInRow = rowItems[rowItems.indexOf(item) + 1];
          const maxX = nextInRow ? nextInRow.x : 0.99;
          const optSpan = findRightOption(pageIdx, item.normBox, maxX);
          let optLabel: string;
          if (optSpan) {
            usedSpans.add(optSpan);
            optLabel = formatPrintedLabel(optSpan.text);
          } else {
            optLabel = formatFieldLabel(rawName);
          }

          suggestedFields.push({
            label: optLabel,
            cftw_tag: String(seqTag++),
            widget: 'yesnochk',
            required: false,
            label_position: 'beside',
            row_num: cbRow,
            col_num: colIdx,
            box: item.normBox,
            extraBoxes: item.extraBoxes.length > 0 ? item.extraBoxes : undefined,
            sourcePdfFieldName: rawName,
          });
        });
      }
      continue;
    }

    // 3. Standard multi-column row (text, date, dropdown, or mixed checkbox + text)
    let curOutRow = -1;
    let emittedInRow = 0;

    rowItems.forEach((item, idx) => {
      const { field, normBox, extraBoxes } = item;
      const rawName = field.getName();

      // Consolidate ProSuite parent.subtag fields (e.g., subject.full_name + subject.dob + subject.first_last_name -> 1 parent widget with all PDF boxes attached)
      const dotIdx = rawName.indexOf('.');
      if (dotIdx > 0 && dotIdx < rawName.length - 1) {
        const parent = rawName.slice(0, dotIdx).trim();
        const sub = rawName.slice(dotIdx + 1).trim();
        const subs = parentSubtagMap.get(parent);
        if (subs && (subs.size >= 2 || sub.toLowerCase() === 'signature' || sub.toLowerCase() === 'time' || sub.toLowerCase() === 'date')) {
          templateSubtagBindings[rawName] = `${parent}.${sub}`;
          const taggedBox = { ...normBox, subtag: sub };
          const taggedExtras = extraBoxes.map((eb) => ({ ...eb, subtag: sub }));
          const existingParent = emittedParentSuggestions.get(parent);
          if (existingParent) {
            if (!existingParent.extraBoxes) existingParent.extraBoxes = [];
            existingParent.extraBoxes.push(taggedBox, ...taggedExtras);
            return;
          }
          if (curOutRow === -1) curOutRow = outRowNum++;
          const parentWidget = inferParentWidgetFromSubtags(parent, subs);
          const parentSuggestion: ExtractedFieldSuggestion = {
            label: formatFieldLabel(parent),
            cftw_tag: parent,
            widget: parentWidget,
            required: false,
            label_position: 'above',
            row_num: curOutRow,
            col_num: emittedInRow++,
            box: taggedBox,
            extraBoxes: taggedExtras.length > 0 ? taggedExtras : undefined,
            sourcePdfFieldName: rawName,
          };
          emittedParentSuggestions.set(parent, parentSuggestion);
          suggestedFields.push(parentSuggestion);
          return;
        }
      }

      let label: string;
      if (field instanceof PDFCheckBox) {
        const nextInRow = rowItems[idx + 1];
        const maxX = nextInRow ? nextInRow.x : 0.99;
        const optSpan = findRightOption(pageIdx, normBox, maxX);
        if (optSpan) {
          usedSpans.add(optSpan);
          label = formatPrintedLabel(optSpan.text);
        } else {
          label = formatFieldLabel(rawName);
        }
      } else {
        const aboveSpan = findNearestAbove(pageIdx, normBox.x, normBox.y, 0.032);
        if (aboveSpan) {
          usedSpans.add(aboveSpan);
          label = formatPrintedLabel(aboveSpan.text);
        } else {
          label = formatFieldLabel(rawName);
        }
      }

      let widget = inferWidgetFromLabel(`${label} ${rawName}`);
      let dropdownOptions: string[] | undefined;

      if (field instanceof PDFCheckBox) {
        widget = 'yesnochk';
      } else if (field instanceof PDFDropdown) {
        widget = 'cbocustom';
        dropdownOptions = field.getOptions();
      } else if (field instanceof PDFRadioGroup) {
        widget = 'cbocustom';
        dropdownOptions = field.getOptions();
      } else if (field instanceof PDFTextField) {
        if (field.isMultiline() || normBox.height >= 0.036) {
          widget = 'ztextedit';
        }
      }

      // Reuse existing field if the exact same report field appears again (e.g. Case #, Subject Name on pages 2-4)
      const reuseKey = getReusableFieldKey(label, widget);
      if (reuseKey && reusableByKey.has(reuseKey)) {
        const existingField = reusableByKey.get(reuseKey)!;
        if (!existingField.extraBoxes) existingField.extraBoxes = [];
        existingField.extraBoxes.push(normBox, ...extraBoxes);
        return;
      }

      if (curOutRow === -1) curOutRow = outRowNum++;
      const tag = String(seqTag++);

      const suggestion: ExtractedFieldSuggestion = {
        label,
        cftw_tag: tag,
        widget,
        required: false,
        label_position: widget === 'yesnochk' ? 'beside' : 'above',
        row_num: curOutRow,
        col_num: emittedInRow++,
        box: normBox,
        extraBoxes: extraBoxes.length > 0 ? extraBoxes : undefined,
        dropdownOptions,
        sourcePdfFieldName: rawName,
      };
      suggestedFields.push(suggestion);
      if (reuseKey) reusableByKey.set(reuseKey, suggestion);
    });
  }

  return {
    base64,
    pageCount,
    isFillable: fields.length > 0,
    suggestedFields,
    templateSubtagBindings,
  };
}

/**
 * Parse an Excel .xlsx workbook using JSZip to extract cell labels and existing {tag} placeholders
 * while preserving 100% of spreadsheet formatting.
 */
export async function parseXlsxTemplate(file: File): Promise<{
  base64: string;
  existingTags: string[];
  suggestedFields: ExtractedFieldSuggestion[];
  plainTextPreview: string;
}> {
  const buf = await file.arrayBuffer();
  const base64 = arrayBufferToBase64(buf);
  const zip = await JSZip.loadAsync(buf);

  const sharedFile = zip.file('xl/sharedStrings.xml');
  const sharedStrings: string[] = [];
  if (sharedFile) {
    const xml = await sharedFile.async('string');
    const siMatches = xml.match(/<si[\s>][\s\S]*?<\/si>/g) || [];
    for (const si of siMatches) {
      const texts = Array.from(si.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)).map((m) => m[1]);
      sharedStrings.push(texts.join('').trim());
    }
  }

  const lines = sharedStrings.filter((s) => s.length >= 2 && s.length <= 80);
  const plainTextPreview = lines.join('\n');
  const existingTags: string[] = [];
  const tagRegex = /\{([^{}]+)\}/g;
  let m: RegExpExecArray | null;
  while ((m = tagRegex.exec(plainTextPreview)) !== null) {
    const t = m[1].trim();
    if (t && !existingTags.includes(t)) existingTags.push(t);
  }

  const suggestedFields: ExtractedFieldSuggestion[] = [];
  const seenLabels = new Set<string>();

  for (const line of lines) {
    const clean = line.replace(/\{[^{}]+\}/g, '').replace(/[:_]+$/g, '').trim();
    if (clean.length < 2 || seenLabels.has(clean.toLowerCase())) continue;
    seenLabels.add(clean.toLowerCase());
    const tag = String(suggestedFields.length + 1);
    suggestedFields.push({
      label: formatFieldLabel(clean),
      cftw_tag: tag,
      widget: inferWidgetFromLabel(clean),
      required: false,
      label_position: 'above',
      row_num: Math.floor(suggestedFields.length / 2),
      col_num: suggestedFields.length % 2,
    });
  }

  return { base64, existingTags, suggestedFields, plainTextPreview };
}

/**
 * Inject {tag} placeholders into an Excel .xlsx workbook's sharedStrings.xml next to matching labels.
 */
export async function injectXlsxTags(
  xlsxBase64: string,
  widgets: CustomFormTypeWidget[],
  templateSubtagBindings?: Record<string, string>
): Promise<{ updatedBase64: string; injectedCount: number }> {
  const zip = await JSZip.loadAsync(base64ToUint8Array(xlsxBase64));
  const sharedFile = zip.file('xl/sharedStrings.xml');
  if (!sharedFile) return { updatedBase64: xlsxBase64, injectedCount: 0 };

  let xml = await sharedFile.async('string');
  let injectedCount = 0;

  if (templateSubtagBindings) {
    for (const [labelKey, fullTag] of Object.entries(templateSubtagBindings)) {
      const placeholder = `{${fullTag}}`;
      const escaped = labelKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(<t[^>]*>[^<]*${escaped}\\s*:?)(</t>)`, 'gi');
      let matched = false;
      xml = xml.replace(regex, (full, pre, post) => {
        if (pre.includes(placeholder)) return full;
        matched = true;
        return `${pre} ${placeholder}${post}`;
      });
      if (matched || xml.includes(placeholder)) injectedCount += 1;
    }
  }

  for (const w of widgets) {
    if (!w.cftw_tag || !w.label || w.widget === 'header' || w.row_num < 0) continue;
    const baseTag = w.cftw_tag.replace(/[\[\]{}]/g, '');
    const effectiveTag = w.widget === 'signaturewidget' && !baseTag.includes('.') ? `${baseTag}.signature` : baseTag;
    const placeholder = `{${effectiveTag}}`;
    const escaped = w.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(<t[^>]*>[^<]*${escaped}\\s*:?)(</t>)`, 'gi');
    let matched = false;
    xml = xml.replace(regex, (full, pre, post) => {
      if (pre.includes(placeholder)) return full;
      matched = true;
      return `${pre} ${placeholder}${post}`;
    });
    if (matched || xml.includes(placeholder)) injectedCount += 1;
  }

  zip.file('xl/sharedStrings.xml', xml);
  const outBuf = await zip.generateAsync({ type: 'arraybuffer' });
  return { updatedBase64: arrayBufferToBase64(outBuf), injectedCount };
}

/**
 * ProSuite requires PDF checkbox Export Value to be lowercase "yes" (not pdf-lib's default "Yes" or "On").
 * Renames the on-state key in each widget's /AP /N (and /D) dictionary to /yes, ensures a checkmark style,
 * and initializes the checkbox to unchecked (/Off).
 */
function configureProSuitePdfCheckBox(cb: PDFCheckBox): void {
  const yesName = PDFName.of('yes');
  const offName = PDFName.of('Off');

  for (const widget of cb.acroField.getWidgets()) {
    const ap = widget.dict.lookup(PDFName.of('AP'));
    if (ap instanceof PDFDict) {
      for (const stateKey of ['N', 'D']) {
        const sub = ap.lookup(PDFName.of(stateKey));
        if (sub instanceof PDFDict) {
          for (const key of sub.keys()) {
            const decoded = key.decodeText();
            if (decoded !== 'Off' && decoded !== 'yes') {
              const streamRef = sub.get(key);
              if (streamRef) {
                sub.set(yesName, streamRef);
                sub.delete(key);
              }
            }
          }
        }
      }
    }

    // Ensure a standard checkmark style (/MK /CA = "4") if not already set
    let mk = widget.dict.lookup(PDFName.of('MK'));
    if (!(mk instanceof PDFDict)) {
      mk = widget.dict.context.obj({});
      widget.dict.set(PDFName.of('MK'), mk);
    }
    if (mk instanceof PDFDict && !mk.get(PDFName.of('CA'))) {
      mk.set(PDFName.of('CA'), PDFString.of('4'));
    }

    widget.dict.set(PDFName.of('AS'), offName);
  }

  cb.acroField.dict.set(PDFName.of('V'), offName);
}

/**
 * Apply moved/resized FieldOverlayBox geometry + renamed sequential tags (no brackets)
 * directly to PDF AcroForm fields (updating existing fields or creating new ones on flat PDFs).
 * Supports multiple FieldOverlayBox placements sharing the same widgetId / tag so repeated
 * fields in a report (e.g. Case # on pages 1-4) all populate from the single ProSuite field.
 */
export async function applyPdfLayoutAndTags(
  pdfBase64: string,
  widgets: CustomFormTypeWidget[],
  fieldBoxes?: FieldOverlayBox[],
  templateSubtagBindings?: Record<string, string>
): Promise<string> {
  const pdfDoc = await PDFDocument.load(base64ToUint8Array(pdfBase64), { ignoreEncryption: true });
  const pages = pdfDoc.getPages();
  const form = pdfDoc.getForm();
  const existingFields = form.getFields();
  const fieldByName = new Map(existingFields.map((f) => [f.getName(), f]));
  const widgetById = new Map(widgets.map((w) => [w.custom_form_type_widgetsid, w]));
  const createdByTag = new Map<string, PDFTextField | PDFCheckBox>();

  // 1. Apply any explicit parent.subtag renames first
  if (templateSubtagBindings) {
    for (const [origName, mappedTag] of Object.entries(templateSubtagBindings)) {
      const f = fieldByName.get(origName);
      if (f) {
        const clean = mappedTag.replace(/[\[\]{}]/g, '');
        f.acroField.dict.set(PDFName.of('T'), PDFString.of(clean));
      }
    }
  }

  // 2. Apply moved/resized boxes (or create new AcroForm fields on flat/scanned PDFs)
  if (fieldBoxes && fieldBoxes.length > 0) {
    for (const box of fieldBoxes) {
      const w = widgetById.get(box.widgetId);
      if (!w || w.row_num < 0 || w.widget === 'header') continue;
      const rawClean = w.cftw_tag.replace(/[\[\]{}]/g, '');
      const baseTag = rawClean.includes('.') ? rawClean.slice(0, rawClean.indexOf('.')) : rawClean;
      const cleanTag = box.subtag
        ? `${baseTag}.${box.subtag}`
        : w.widget === 'signaturewidget' && !rawClean.includes('.')
          ? `${rawClean}.signature`
          : rawClean;
      const page = pages[box.pageIndex] || pages[0];
      const crop = page.getCropBox() || page.getMediaBox();
      const rot = ((page.getRotation().angle % 360) + 360) % 360;

      let pdfX = 0;
      let pdfY = 0;
      let pdfW = 0;
      let pdfH = 0;

      if (rot === 90) {
        pdfW = box.height * crop.width;
        pdfH = box.width * crop.height;
        pdfX = crop.x + box.y * crop.width;
        pdfY = crop.y + box.x * crop.height;
      } else if (rot === 180) {
        pdfW = box.width * crop.width;
        pdfH = box.height * crop.height;
        pdfX = crop.x + (1 - box.x - box.width) * crop.width;
        pdfY = crop.y + box.y * crop.height;
      } else if (rot === 270) {
        pdfW = box.height * crop.width;
        pdfH = box.width * crop.height;
        pdfX = crop.x + (1 - box.y - box.height) * crop.width;
        pdfY = crop.y + (1 - box.x - box.width) * crop.height;
      } else {
        pdfW = box.width * crop.width;
        pdfH = box.height * crop.height;
        pdfX = crop.x + box.x * crop.width;
        pdfY = crop.y + crop.height - box.y * crop.height - pdfH;
      }

      const isMultilineBox = w.widget === 'ztextedit' || pdfH >= 28;
      const targetFontSize = isMultilineBox
        ? 9
        : Math.max(7, Math.min(10, Math.round(pdfH * 0.52)));

      const existing = box.sourcePdfFieldName ? fieldByName.get(box.sourcePdfFieldName) : undefined;
      if (existing) {
        existing.acroField.dict.set(PDFName.of('T'), PDFString.of(cleanTag));
        const acroWidgets = existing.acroField.getWidgets();
        const acroWidget = acroWidgets[box.sourcePdfWidgetIndex ?? 0] || acroWidgets[0];
        if (acroWidget) {
          acroWidget.setRectangle({ x: pdfX, y: pdfY, width: pdfW, height: pdfH });
        }
        if (existing instanceof PDFTextField) {
          if (isMultilineBox) {
            existing.enableMultiline();
          } else {
            existing.disableMultiline();
          }
          existing.setFontSize(targetFontSize);
        } else if (existing instanceof PDFCheckBox) {
          configureProSuitePdfCheckBox(existing);
        }
      } else {
        // Create new AcroForm field — or attach an additional widget annotation to an already-created field sharing cleanTag
        try {
          const prevCreated = createdByTag.get(cleanTag);
          if (prevCreated) {
            if (prevCreated instanceof PDFCheckBox) {
              prevCreated.addToPage(page, { x: pdfX, y: pdfY, width: pdfW, height: pdfH, borderWidth: 0 });
              configureProSuitePdfCheckBox(prevCreated);
            } else {
              prevCreated.addToPage(page, { x: pdfX, y: pdfY, width: pdfW, height: pdfH });
            }
          } else if (w.widget === 'yesnochk' || w.widget === 'yesnochk_altdisplay') {
            const cb = form.createCheckBox(cleanTag);
            cb.addToPage(page, { x: pdfX, y: pdfY, width: pdfW, height: pdfH, borderWidth: 0 });
            configureProSuitePdfCheckBox(cb);
            createdByTag.set(cleanTag, cb);
          } else {
            const tf = form.createTextField(cleanTag);
            if (isMultilineBox) tf.enableMultiline();
            tf.setFontSize(targetFontSize);
            tf.addToPage(page, { x: pdfX, y: pdfY, width: pdfW, height: pdfH });
            createdByTag.set(cleanTag, tf);
          }
        } catch {
          // Fallback: if an existing field in the PDF already has cleanTag, attach an annotation to it
          try {
            const found = form.getFieldMaybe(cleanTag);
            if (found instanceof PDFCheckBox) {
              found.addToPage(page, { x: pdfX, y: pdfY, width: pdfW, height: pdfH, borderWidth: 0 });
              configureProSuitePdfCheckBox(found);
            } else if (found instanceof PDFTextField) {
              found.addToPage(page, { x: pdfX, y: pdfY, width: pdfW, height: pdfH });
            }
          } catch {
            // Skip if incompatible field type
          }
        }
      }
    }
  }

  // 3. Ensure ALL PDFCheckBox fields in the document (including dropdown-mapped checkboxes) use ProSuite lowercase "yes"
  for (const f of form.getFields()) {
    if (f instanceof PDFCheckBox) {
      configureProSuitePdfCheckBox(f);
    }
  }

  const bytes = await pdfDoc.save();
  return arrayBufferToBase64(bytes.slice().buffer);
}

/**
 * Package data.json + optional template (.docx, .doc, .xlsx, or .pdf) into a PSSP import-ready .zip Blob.
 */
export async function buildPSSPZip(
  dataJson: PSSPDataJson,
  templateFileName: string | null,
  templateBase64: string | null,
  autoInjectDocxTags = true,
  templateSubtagBindings?: Record<string, string>,
  fieldBoxes?: FieldOverlayBox[]
): Promise<Blob> {
  const zip = new JSZip();

  let finalTemplateBase64 = templateBase64;
  const lowerName = templateFileName?.toLowerCase() || '';

  if (autoInjectDocxTags && templateFileName && templateBase64 && lowerName.endsWith('.docx')) {
    const injected = await injectDocxTags(
      templateBase64,
      dataJson.custom_form_type_widgets,
      templateSubtagBindings
    );
    finalTemplateBase64 = injected.updatedBase64;
  } else if (autoInjectDocxTags && templateFileName && templateBase64 && lowerName.endsWith('.xlsx')) {
    const injected = await injectXlsxTags(
      templateBase64,
      dataJson.custom_form_type_widgets,
      templateSubtagBindings
    );
    finalTemplateBase64 = injected.updatedBase64;
  } else if (
    templateFileName &&
    templateBase64 &&
    lowerName.endsWith('.pdf') &&
    ((templateSubtagBindings && Object.keys(templateSubtagBindings).length > 0) ||
      (fieldBoxes && fieldBoxes.length > 0))
  ) {
    finalTemplateBase64 = await applyPdfLayoutAndTags(
      templateBase64,
      dataJson.custom_form_type_widgets,
      fieldBoxes,
      templateSubtagBindings
    );
  }

  const hasFormTitle = dataJson.custom_form_type_widgets.some(
    (w) => w.cftw_tag === 'form_title' || w.row_num === -1
  );

  const formTypeId = dataJson.custom_form_type_widgets[0]?.custom_form_typesid ?? 1000;

  const formTitleWidget: CustomFormTypeWidget = {
    custom_form_typesid: formTypeId,
    widget: 'zlineedit',
    cbo_name: null,
    cbo_item_name: null,
    additional_widget_info: null,
    label: 'Form Title',
    label_position: 'beside',
    cftw_tag: 'form_title',
    persist: false,
    required: false,
    cftwt_tag: null,
    row_num: -1,
    col_num: 0,
    has_involvement: false,
    bold_label: 4,
    widget_subtype: null,
    seq_prefix_other: null,
    seq_number: null,
    seq_number_of_digits: null,
    sys_record_sequencesid: null,
    description: null,
    number_format: null,
    sequence_time_span: null,
    minimum_sequence_number: null,
    share_sub_sequences: null,
    fill_holes: null,
    is_user_visible: null,
    retain_value: null,
    default_value: null,
    system_managed: false,
    system_managed_description: null,
    display_on_screen: false,
    display_on_printout: false,
    printing_behaviors: null,
    custom_form_type_widgetsid: 99999,
    char_limit: null,
  };

  const isCustomModule = dataJson.custom_form_type.record_type === 'custom_modules';

  // Guard: zlabel (System Data Item) requires a valid parent-table path and is invalid on Custom Modules
  const sanitizedWidgets = dataJson.custom_form_type_widgets.map((w) => {
    if (w.widget === 'zlabel' && (isCustomModule || !w.additional_widget_info?.trim())) {
      return {
        ...w,
        widget: 'zlineedit',
        additional_widget_info: null,
        default_value: w.default_value ?? '',
      };
    }
    return w;
  });

  const widgetsWithFormTitle = hasFormTitle
    ? sanitizedWidgets
    : [formTitleWidget, ...sanitizedWidgets];

  const rawTag = dataJson.custom_form_type.tag || 'custom_form';
  const finalTag = isCustomModule && !rawTag.startsWith('_custom_') ? `_custom_${rawTag}` : rawTag;

  // Only scalar/supported widget types are valid columns in a Custom Module logscreen_definition
  const LIST_SCREEN_WIDGETS = new Set([
    'zlineedit',
    'zdateedit',
    'zdatetimeedit',
    'zfloatedit',
    'zspinbox',
    'zmoneyedit',
    'yesnocbo',
    'yesnochk',
    'ztextedit',
    'sequenceLineEdit',
    'cbopersonnel',
    'linktorecord',
  ]);

  const xmlEsc = (s: string) =>
    String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  let logscreenDef = dataJson.custom_form_type.logscreen_definition;
  if (isCustomModule && !logscreenDef) {
    const usedNames = new Set<string>();
    const listCols = widgetsWithFormTitle
      .filter((w) => w.row_num >= 0 && LIST_SCREEN_WIDGETS.has(w.widget) && w.cftw_tag && !/[.\s]/.test(w.cftw_tag))
      .slice(0, 6);

    const fieldXml = listCols
      .map((w, i) => {
        let fieldId = `${finalTag}.${w.cftw_tag}`;
        let iface = w.label.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || `Field_${i + 1}`;
        if (w.widget === 'cbopersonnel') {
          fieldId += '.lastfirstname';
          iface = 'Last_First_Name';
        } else if (w.widget === 'linktorecord') {
          fieldId += w.additional_widget_info === 'Case' ? '.case_datetime' : '.incident_date_from';
          iface = w.additional_widget_info === 'Case' ? 'Incident_Start_Date_Time' : 'CFS_Date_Time';
        }
        let uniqueIface = iface;
        let suffix = 2;
        while (usedNames.has(uniqueIface)) {
          uniqueIface = `${iface}_${suffix++}`;
        }
        usedNames.add(uniqueIface);
        return `\t\t<field h="10" id="${xmlEsc(fieldId)}" interfaces_name="${xmlEsc(uniqueIface)}" w="10" x="${i}" y="0"/>`;
      })
      .join('\n');

    logscreenDef = `<?xml version="1.0" ?>\n<zreport chart_type="" font_size="8.0" hide_individual_records="False" link_column="None" orientation="landscape" page_break="None" row_spacing="0" show_filters="True" type="list">\n\t<fields>\n${fieldXml}\n\t</fields>\n\t<labels/>\n\t<user_defined_fields/>\n\t<groups/>\n\t<sorts/>\n\t<aggregate_fields/>\n\t<aggregate_labels/>\n\t<charted_value_field/>\n\t<filter>\n\t\t<And/>\n\t</filter>\n</zreport>\n`;
  }

  const detectedFileType: TemplateFileType = templateFileName
    ? lowerName.endsWith('.pdf')
      ? 'pdf'
      : lowerName.endsWith('.doc')
        ? 'doc'
        : lowerName.endsWith('.xlsx')
          ? 'xlsx'
          : lowerName.endsWith('.xls')
            ? 'xls'
            : 'docx'
    : dataJson.custom_form_type.filetype;

  const widgetIdToTag = new Map(widgetsWithFormTitle.map((w) => [w.custom_form_type_widgetsid, w.cftw_tag]));
  const cleanFieldMappings = (dataJson.custom_form_field_mappings || [])
    .filter((m) => widgetIdToTag.has(m.custom_form_type_widgetsid))
    .map((m) => ({
      ...m,
      field_tag: widgetIdToTag.get(m.custom_form_type_widgetsid) || m.field_tag,
    }));

  const normalizedData: PSSPDataJson = {
    schema_version: String(dataJson.schema_version || '219'),
    custom_form_type: {
      ...dataJson.custom_form_type,
      tag: finalTag,
      parenttable: isCustomModule ? 'custom_modules' : dataJson.custom_form_type.parenttable,
      logscreen_definition: isCustomModule ? logscreenDef : null,
      propertyid:
        dataJson.custom_form_type.propertyid ??
        (templateFileName ? 100001 : null),
      filetype: detectedFileType,
      property_desc: templateFileName
        ? templateFileName.replace(/\.(docx|doc|xlsx|xls|pdf)$/i, '')
        : dataJson.custom_form_type.property_desc,
      property_subtype: templateFileName ? 'attached_doc' : dataJson.custom_form_type.property_subtype,
    },
    custom_form_type_widgets: widgetsWithFormTitle,
    custom_form_field_mappings: cleanFieldMappings,
  };

  // All reference PSSP exports use compact single-line JSON, STORE compression, and DOS platform flags
  zip.file('data.json', JSON.stringify(normalizedData));

  if (templateFileName && finalTemplateBase64) {
    zip.file(templateFileName, base64ToUint8Array(finalTemplateBase64));
  }

  return zip.generateAsync({ type: 'blob', compression: 'STORE', platform: 'DOS' });
}
