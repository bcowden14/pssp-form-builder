import type { ExtractedFieldSuggestion } from '../types/pssp';
import { sanitizeTag } from '../data/psspCatalog';
import { inferWidgetFromLabel } from './parsers';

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
 * Use Gemini Vision (gemini-2.5-flash) to extract form fields from a scanned PDF or image
 * and map them to Public Safety Suite Pro widget types and tags.
 */
export async function extractFieldsWithGeminiAI(
  fileBase64: string,
  mimeType: string,
  apiKey: string,
  forPdf = false
): Promise<{ formName: string; fields: ExtractedFieldSuggestion[] }> {
  const prompt = `You are an expert in CentralSquare Public Safety Suite Pro (PSSP) Custom Forms.
Analyze the attached physical/scanned form document or image and extract EVERY fillable field, checkbox, dropdown, date/time, signature, and section header in reading order.

For each field, choose the most accurate PSSP widget type from:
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
- cbocustom (custom dropdown or multiple-choice group; include dropdownOptions array)
- cbopersonnel (officer / supervisor / personnel)
- znamewidgetpersonbusiness (person or business name)
- zaddresswidget (street address)
- zlabel (system auto-pull data item like Case #, CFS #, Incident #)
- signaturewidget (signature line)
- header (section heading)

Return ONLY valid JSON with this exact shape:
{
  "formName": "Detected Form Title",
  "fields": [
    {
      "label": "Field Label",
      "cftw_tag": "snake_case_tag_no_brackets",
      "widget": "zlineedit",
      "required": false,
      "label_position": "above",
      "dropdownOptions": ["Option 1", "Option 2"]
    }
  ]
}`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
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
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errText.slice(0, 200)}`);
  }

  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
  const parsed = JSON.parse(rawText);

  const seen = new Set<string>();
  const fields: ExtractedFieldSuggestion[] = (parsed.fields || []).map((f: any) => {
    let tag = sanitizeTag(f.cftw_tag || f.label || 'field', forPdf);
    let idx = 2;
    while (seen.has(tag)) {
      tag = `${sanitizeTag(f.cftw_tag || f.label || 'field', forPdf)}_${idx++}`;
    }
    seen.add(tag);
    return {
      label: String(f.label || tag),
      cftw_tag: tag,
      widget: String(f.widget || inferWidgetFromLabel(String(f.label || ''))),
      required: Boolean(f.required),
      label_position: f.label_position === 'beside' ? 'beside' : 'above',
      dropdownOptions: Array.isArray(f.dropdownOptions) ? f.dropdownOptions.map(String) : undefined,
    };
  });

  return {
    formName: String(parsed.formName || 'Scanned Custom Form'),
    fields,
  };
}

/**
 * Client-side fallback heuristic extractor when no AI API key is configured.
 * Parses pasted text or OCR lines into PSSP field suggestions.
 */
export function extractFieldsFromTextHeuristic(
  rawText: string,
  forPdf = false
): ExtractedFieldSuggestion[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const results: ExtractedFieldSuggestion[] = [];
  const seen = new Set<string>();

  for (const line of lines) {
    const cleaned = line.replace(/[:_\[\]]+$/g, '').trim();
    if (cleaned.length < 2 || cleaned.length > 80) continue;
    let tag = sanitizeTag(cleaned, forPdf);
    let suffix = 2;
    while (seen.has(tag)) {
      tag = `${sanitizeTag(cleaned, forPdf)}_${suffix++}`;
    }
    seen.add(tag);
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
