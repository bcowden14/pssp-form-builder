export type FormKind = 'custom_form' | 'custom_module';
export type FormLayout = 'row' | 'column';
export type LabelPosition = 'above' | 'beside';
export type PrintingBehavior = 'print_desc' | 'pdf_field_map' | null;
export type TemplateFileType = 'docx' | 'doc' | 'xlsx' | 'xls' | 'pdf' | null;

export interface FieldOverlayBox {
  widgetId: number;
  pageIndex: number;
  /** Normalized 0..1 coordinates from top-left of the page */
  x: number;
  y: number;
  width: number;
  height: number;
  sourcePdfFieldName?: string;
  /** Annotation index when a single PDF AcroForm field appears multiple times across a PDF */
  sourcePdfWidgetIndex?: number;
  /** Optional ProSuite sub-tag for this specific template placement (e.g., "dob", "first_last_name", "time") */
  subtag?: string;
}

export interface CustomFormType {
  record_type: string;
  name: string;
  tag: string;
  layout: FormLayout;
  allow_manual_add: boolean;
  use_for_tag: string | null;
  propertyid: number | null;
  property_desc: string | null;
  property_subtype: string | null;
  logscreen_definition: string | null;
  edit_by_default: boolean;
  parenttable: string;
  filetype: TemplateFileType;
  pfc_description: string | null;
  pfs_description: string | null;
}

export interface CustomFormTypeWidget {
  custom_form_typesid: number;
  widget: string;
  cbo_name: string | null;
  cbo_item_name: string | null;
  additional_widget_info: string | null;
  label: string;
  label_position: LabelPosition;
  cftw_tag: string;
  persist: boolean;
  required: boolean;
  cftwt_tag: string | null;
  row_num: number;
  col_num: number;
  has_involvement: boolean;
  bold_label: number;
  widget_subtype: string | null;
  seq_prefix_other: string | null;
  seq_number: number | null;
  seq_number_of_digits: number | null;
  sys_record_sequencesid: number | null;
  description: string | null;
  number_format: string | null;
  sequence_time_span: string | null;
  minimum_sequence_number: number | null;
  share_sub_sequences: boolean | null;
  fill_holes: boolean | null;
  is_user_visible: boolean | null;
  retain_value: boolean | null;
  default_value: string | null;
  system_managed: boolean;
  system_managed_description: string | null;
  display_on_screen: boolean;
  display_on_printout: boolean;
  printing_behaviors: PrintingBehavior;
  custom_form_type_widgetsid: number;
  char_limit: number | null;
}

export interface CustomFormFieldMapping {
  field_tag: string;
  custom_form_type_widgetsid: number;
  field_mappings: Record<string, string>;
}

export interface PSSPDataJson {
  schema_version: string;
  custom_form_type: CustomFormType;
  custom_form_type_widgets: CustomFormTypeWidget[];
  custom_form_field_mappings: CustomFormFieldMapping[];
}

export interface SavedFormRecord {
  id: string;
  name: string;
  state?: string;
  kind: FormKind;
  moduleName: string;
  formTypeLabel: string;
  updatedAt: string;
  sourceType: 'blank' | 'zip' | 'docx' | 'xlsx' | 'pdf_fillable' | 'pdf_flat' | 'image';
  dataJson: PSSPDataJson;
  templateFileName: string | null;
  templateFileType: TemplateFileType;
  templateBase64: string | null;
  previewImageBase64?: string | null;
  documentPreviewText?: string | null;
  /** Interactive visual overlay boxes for moving/resizing fields on PDF or Image previews */
  fieldBoxes?: FieldOverlayBox[];
  /** Maps template field names or labels to parent.subtag strings (e.g. "owner_address" -> "13.address") */
  templateSubtagBindings?: Record<string, string>;
  notes?: string;
}

export interface ExtractedFieldSuggestion {
  label: string;
  cftw_tag: string;
  widget: string;
  required: boolean;
  label_position: LabelPosition;
  row_num?: number;
  col_num?: number;
  box?: Omit<FieldOverlayBox, 'widgetId'>;
  /** Additional template placements (e.g., Case # repeated on pages 2-4) that reuse this same data field */
  extraBoxes?: Omit<FieldOverlayBox, 'widgetId'>[];
  additional_widget_info?: string | null;
  cbo_name?: string | null;
  dropdownOptions?: string[];
  sourcePdfFieldName?: string;
  /** Child sub-tag bindings collapsed into this parent widget (sourceFieldName -> subtag like "name" or "address") */
  childSubtagMap?: Record<string, string>;
}
