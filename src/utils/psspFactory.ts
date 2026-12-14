import type {
  CustomFormType,
  CustomFormTypeWidget,
  PSSPDataJson,
  TemplateFileType,
} from '../types/pssp';
import { PSSP_WIDGETS, sanitizeTag } from '../data/psspCatalog';

let widgetIdCounter = 50000;

export function nextWidgetId(): number {
  widgetIdCounter += 1;
  return widgetIdCounter;
}

export function createDefaultFormType(overrides?: Partial<CustomFormType>): CustomFormType {
  const name = overrides?.name || 'New Custom Form';
  return {
    record_type: 'cases',
    name,
    tag: sanitizeTag(name),
    layout: 'row',
    allow_manual_add: true,
    use_for_tag: null,
    propertyid: null,
    property_desc: null,
    property_subtype: null,
    logscreen_definition: null,
    edit_by_default: false,
    parenttable: 'cases',
    filetype: null,
    pfc_description: null,
    pfs_description: null,
    ...overrides,
  };
}

export function createDefaultWidget(
  partial: Partial<CustomFormTypeWidget> & { label?: string; widget?: string }
): CustomFormTypeWidget {
  const widgetType = partial.widget || 'zlineedit';
  const def = PSSP_WIDGETS.find((w) => w.widget === widgetType);
  const label = partial.label ?? 'New Field';
  const tag = partial.cftw_tag ?? sanitizeTag(label);

  return {
    custom_form_typesid: partial.custom_form_typesid ?? 1000,
    widget: widgetType,
    cbo_name: partial.cbo_name ?? (widgetType === 'cbocustom' ? label : null),
    cbo_item_name: partial.cbo_item_name ?? null,
    additional_widget_info:
      partial.additional_widget_info !== undefined
        ? partial.additional_widget_info
        : (def?.defaultAdditionalInfo ?? null),
    label,
    label_position: partial.label_position ?? 'above',
    cftw_tag: tag,
    persist: partial.persist ?? false,
    required: partial.required ?? false,
    cftwt_tag: partial.cftwt_tag ?? null,
    row_num: partial.row_num ?? 0,
    col_num: partial.col_num ?? 0,
    has_involvement: partial.has_involvement ?? false,
    bold_label: partial.bold_label ?? 4,
    widget_subtype:
      partial.widget_subtype !== undefined
        ? partial.widget_subtype
        : (def?.defaultSubtype ?? null),
    seq_prefix_other: null,
    seq_number: 0,
    seq_number_of_digits: 0,
    sys_record_sequencesid: null,
    description: partial.description ?? null,
    number_format: null,
    sequence_time_span: null,
    minimum_sequence_number: null,
    share_sub_sequences: null,
    fill_holes: null,
    is_user_visible: null,
    retain_value: false,
    default_value:
      partial.default_value !== undefined
        ? partial.default_value
        : widgetType === 'yesnochk' || widgetType === 'yesnochk_altdisplay'
          ? 'false'
          : widgetType === 'zlineedit' || widgetType === 'ztextedit'
            ? ''
            : null,
    system_managed: false,
    system_managed_description: '',
    display_on_screen: false,
    display_on_printout: false,
    printing_behaviors: partial.printing_behaviors ?? 'print_desc',
    custom_form_type_widgetsid: partial.custom_form_type_widgetsid ?? nextWidgetId(),
    char_limit: partial.char_limit ?? 0,
  };
}

export function createEmptyDataJson(
  name = 'New Custom Form',
  recordType = 'cases',
  parenttable = 'cases',
  filetype: TemplateFileType = null
): PSSPDataJson {
  return {
    schema_version: '219',
    custom_form_type: createDefaultFormType({
      name,
      tag: sanitizeTag(name),
      record_type: recordType,
      parenttable,
      filetype,
    }),
    custom_form_type_widgets: [],
    custom_form_field_mappings: [],
  };
}
