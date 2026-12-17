import type { ExtractedFieldSuggestion } from '../types/pssp';
import { getReusableFieldKey, inferWidgetFromLabel } from './parsers';
import { generateJsonWithFirebaseAI, isFirebaseConfigured } from './firebase';

const GEMINI_KEY_STORAGE = 'pssp_builder_gemini_api_key';

export function getSavedGeminiApiKey(): string {
  return localStorage.getItem(GEMINI_KEY_STORAGE) || '';
}

export function saveGeminiApiKey(key: string): void {
  if (key.trim()) {
    localStorage.setItem(GEMINI_KEY_STORAGE, key.trim());
  } else {
    localStorage.removeItem(GEMINI_KEY_STORAGE);
  }
}

/**
 * Verify a Gemini API key (AQ.* or AIza...) with a minimal generateContent ping.
 */
export async function testGeminiApiKey(
  apiKey: string
): Promise<{ ok: boolean; endpoint?: string; message: string }> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) return { ok: false, message: 'No API key saved.' };

  const payload = JSON.stringify({
    contents: [{ parts: [{ text: 'Reply with OK' }] }],
    generationConfig: { maxOutputTokens: 8, temperature: 0 },
  });

  const studioUrl =
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
  try {
    const resp = await fetch(studioUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cleanKey },
      body: payload,
    });
    if (resp.ok) {
      return { ok: true, endpoint: 'Google AI Studio', message: 'Connected to Gemini 2.5 Flash (Google AI Studio).' };
    }
    if (cleanKey.startsWith('AQ.') && (resp.status === 401 || resp.status === 403)) {
      const vertexUrl =
        'https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-2.5-flash:generateContent';
      const vResp = await fetch(vertexUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cleanKey },
        body: payload,
      });
      if (vResp.ok) {
        return { ok: true, endpoint: 'Vertex AI Express', message: 'Connected to Gemini 2.5 Flash (Vertex AI Express).' };
      }
      const errTxt = await vResp.text();
      return { ok: false, message: `Connection failed (${vResp.status}): ${errTxt.slice(0, 160)}` };
    }
    const errTxt = await resp.text();
    return { ok: false, message: `Connection failed (${resp.status}): ${errTxt.slice(0, 160)}` };
  } catch (err: any) {
    return { ok: false, message: err?.message || 'Network error while testing Gemini API key.' };
  }
}

/**
 * Use Gemini Vision (gemini-2.5-flash) to extract form fields from a scanned PDF or image
 * and map them to Public Safety Suite Pro widget types and sequential numeric tags (1, 2, 3...).
 */
export async function extractFieldsWithGeminiAI(
  fileBase64: string,
  mimeType: string,
  apiKey: string,
  _forPdf = false
): Promise<{ formName: string; fields: ExtractedFieldSuggestion[] }> {
  const prompt = `You are an expert in CentralSquare Public Safety Suite Pro (PSSP) Custom Forms.
Analyze the attached physical/scanned form document or image and locate EVERY fillable blank line, input box, checkbox, dropdown, date/time, and signature area in reading order (top to bottom, left to right).

IMPORTANT:
- For each fillable field, return its exact fillable area bounding box as "box_2d": [ymin, xmin, ymax, xmax] where coordinates are integers from 0 to 1000 relative to the page dimensions (0=top/left edge, 1000=bottom/right edge).
- Box the BLANK INPUT AREA or CHECKBOX SQUARE where the user writes/checks, NOT the printed label text next to it.
- Include "page": 0 (0-indexed page number).
- Use clean Title Case for every "label" (e.g. "Inspection Date", "Vehicle Identification Number (VIN)").
- CHECKBOX GROUPS: When a printed label has multiple checkboxes underneath it (for example "VIN Location" followed by checkboxes "Dashboard", "Door / Pillar", "Frame", "Other"), emit a "header" entry for the parent label ("VIN Location", with no box_2d) immediately before the checkboxes, and give each checkbox its exact printed option label ("Dashboard", "Door / Pillar", "Frame", "Other") — NEVER numbered names like "VIN Location 0".
- REPEATED FIELDS: If the exact same report data field appears multiple times across pages (e.g., "Case Number", "Date of Arrest", "Subject Name", "VIN" repeated in page headers), give every occurrence the EXACT same "label" and "widget" so they automatically share one data field while keeping each box_2d placement.
- Also emit "header" entries for major section headings (e.g. "1. Inspection Information").

Choose the most accurate PSSP widget type from:
- header (section heading or parent label for a group of checkboxes)
- zlineedit (short text)
- ztextedit (multi-line text / narrative / comments)
- zdateedit (date)
- zdatetimeedit (date & time)
- zspinbox (integer number)
- zfloatedit (decimal number)
- zmoneyedit (currency)
- yesnochk (single checkbox)
- yesnocbo (Yes/No dropdown)
- yesnocbolineedit (Yes/No with explanation)
- cbocustom (custom dropdown; include dropdownOptions array)
- cbostandard (standard code list like race, sex, state)
- cbopersonnel (officer / supervisor / personnel)
- znamewidgetpersonbusiness (person or business name)
- zvehiclewidget (vehicle record)
- zaddresswidget (street address)
- zlabel (system auto-pull data item like Case #, CFS #, Incident #)
- signaturewidget (signature line)

Return ONLY valid JSON with this exact shape:
{
  "formName": "Detected Form Title",
  "fields": [
    {
      "label": "Inspection Date",
      "widget": "zdateedit",
      "required": false,
      "label_position": "above",
      "page": 0,
      "box_2d": [180, 50, 210, 250],
      "dropdownOptions": []
    }
  ]
}`;

  let rawText = '{}';

  if (isFirebaseConfigured()) {
    rawText = await generateJsonWithFirebaseAI(prompt, fileBase64, mimeType);
  } else {
    const payload = JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: mimeType,
                data: fileBase64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.1,
      },
    });

    const cleanKey = apiKey.trim();
    const studioUrl =
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

    let response = await fetch(studioUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': cleanKey,
      },
      body: payload,
    });

    // If an AQ.* key is a Vertex AI Express key, automatically retry on aiplatform.googleapis.com
    if (!response.ok && cleanKey.startsWith('AQ.') && (response.status === 401 || response.status === 403)) {
      const vertexUrl =
        'https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-2.5-flash:generateContent';
      const vertexResp = await fetch(vertexUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': cleanKey,
        },
        body: payload,
      });
      if (vertexResp.ok) {
        response = vertexResp;
      }
    }

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Gemini API error (${response.status}): ${errText.slice(0, 200)}`);
    }

    const data = await response.json();
    rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
  }

  const cleanedJson = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const parsed = JSON.parse(cleanedJson || '{}');

  const rawItems = (parsed.fields || []).map((f: any, idx: number) => {
    const pageIndex = typeof f.page === 'number' && f.page >= 0 ? Math.floor(f.page) : 0;
    let box: ExtractedFieldSuggestion['box'];
    if (Array.isArray(f.box_2d) && f.box_2d.length === 4) {
      const [ymin, xmin, ymax, xmax] = f.box_2d.map(Number);
      if (
        Number.isFinite(ymin) &&
        Number.isFinite(xmin) &&
        Number.isFinite(ymax) &&
        Number.isFinite(xmax) &&
        xmax > xmin &&
        ymax > ymin
      ) {
        box = {
          pageIndex,
          x: Math.max(0, Math.min(0.99, xmin / 1000)),
          y: Math.max(0, Math.min(0.99, ymin / 1000)),
          width: Math.max(0.012, Math.min(1, (xmax - xmin) / 1000)),
          height: Math.max(0.012, Math.min(1, (ymax - ymin) / 1000)),
        };
      }
    }
    return {
      raw: f,
      origIdx: idx,
      pageIndex,
      box,
      sortY: box ? box.y : -1,
    };
  });

  // Anchor unboxed headers right above the next boxed item on the same page so they never scramble out of order
  for (let i = rawItems.length - 1; i >= 0; i--) {
    if (rawItems[i].sortY < 0) {
      let anchorY = 0.999;
      for (let j = i + 1; j < rawItems.length; j++) {
        if (rawItems[j].pageIndex === rawItems[i].pageIndex && rawItems[j].sortY >= 0) {
          anchorY = Math.max(0, rawItems[j].sortY - 0.004);
          break;
        }
      }
      rawItems[i].sortY = anchorY;
    }
  }

  // Sort by page, then visual y, then visual x (preserving original order for tied headers)
  rawItems.sort((a: any, b: any) => {
    if (a.pageIndex !== b.pageIndex) return a.pageIndex - b.pageIndex;
    if (Math.abs(a.sortY - b.sortY) > 0.018) return a.sortY - b.sortY;
    if (!a.box || !b.box) return a.origIdx - b.origIdx;
    return a.box.x - b.box.x;
  });

  // Group into multi-column rows matching the physical form
  const rows: any[][] = [];
  for (const item of rawItems) {
    const lastRow = rows[rows.length - 1];
    const itemY = item.box ? item.box.y : -1;
    const lastY = lastRow?.[0]?.box ? lastRow[0].box.y : -2;
    if (
      lastRow &&
      item.box &&
      lastRow[0].box &&
      lastRow[0].pageIndex === item.pageIndex &&
      Math.abs(lastY - itemY) <= 0.018
    ) {
      lastRow.push(item);
    } else {
      rows.push([item]);
    }
  }

  const fields: ExtractedFieldSuggestion[] = [];
  const reusableByKey = new Map<string, ExtractedFieldSuggestion>();
  let seq = 1;
  let hdrCount = 1;
  let outRowIdx = 0;

  rows.forEach((rowItems) => {
    rowItems.sort((a, b) => (a.box?.x ?? 0) - (b.box?.x ?? 0));
    let curRow = -1;
    let colIdx = 0;

    rowItems.forEach((item) => {
      const f = item.raw;
      const label = String(f.label || `Field ${seq}`);
      const widget = String(f.widget || inferWidgetFromLabel(label));

      // Reuse existing field if the same report field appears again (e.g., Case # on pages 2-4)
      const reuseKey = getReusableFieldKey(label, widget);
      if (reuseKey && reusableByKey.has(reuseKey) && item.box) {
        const existingField = reusableByKey.get(reuseKey)!;
        if (!existingField.extraBoxes) existingField.extraBoxes = [];
        existingField.extraBoxes.push(item.box);
        return;
      }

      if (curRow === -1) curRow = outRowIdx++;
      const suggestion: ExtractedFieldSuggestion = {
        label,
        cftw_tag: widget === 'header' ? `hdr_${hdrCount++}` : String(seq++),
        widget,
        required: Boolean(f.required),
        label_position: widget === 'yesnochk' ? 'beside' : f.label_position === 'beside' ? 'beside' : 'above',
        row_num: curRow,
        col_num: colIdx++,
        box: item.box,
        dropdownOptions:
          Array.isArray(f.dropdownOptions) && f.dropdownOptions.length > 0
            ? f.dropdownOptions.map(String)
            : undefined,
      };
      fields.push(suggestion);
      if (reuseKey) reusableByKey.set(reuseKey, suggestion);
    });
  });

  return {
    formName: String(parsed.formName || 'Scanned Custom Form'),
    fields,
  };
}

/**
 * Client-side fallback heuristic extractor when no AI API key is configured.
 * Parses pasted text or OCR lines into PSSP field suggestions with sequential numeric tags (1, 2, 3...).
 */
export function extractFieldsFromTextHeuristic(
  rawText: string,
  _forPdf = false
): ExtractedFieldSuggestion[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const results: ExtractedFieldSuggestion[] = [];

  for (const line of lines) {
    const cleaned = line.replace(/[:_\[\]]+$/g, '').trim();
    if (cleaned.length < 2 || cleaned.length > 80) continue;
    const tag = String(results.length + 1);
    results.push({
      label: cleaned,
      cftw_tag: tag,
      widget: inferWidgetFromLabel(cleaned),
      required: false,
      label_position: 'above',
    });
  }

  return results;
}
