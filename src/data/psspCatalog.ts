export interface PSSPFormTypeOption {
  label: string;
  record_type: string;
  parenttable: string;
  isReceipt?: boolean;
}

export interface PSSPModuleDefinition {
  module: string;
  formTypes: PSSPFormTypeOption[];
}

/**
 * All 10 modules and their supported custom form types from the
 * Public Safety Suite Pro Custom Forms Configuration Guide.
 */
export const PSSP_MODULES: PSSPModuleDefinition[] = [
  {
    module: 'Agency Administration',
    formTypes: [
      { label: 'Service Dog', record_type: 'service_dog', parenttable: 'service_dog' },
    ],
  },
  {
    module: 'CAD',
    formTypes: [
      { label: 'Alarm Billing', record_type: 'alarm_billing', parenttable: 'alarm_billing' },
      { label: 'CFS', record_type: 'cfs', parenttable: 'cfs' },
      { label: 'Tow Call', record_type: 'tow_call', parenttable: 'tow_call' },
    ],
  },
  {
    module: 'Cases',
    formTypes: [
      { label: 'Case', record_type: 'cases', parenttable: 'cases' },
      { label: 'Intel Case', record_type: 'intel_cases', parenttable: 'intel_cases' },
    ],
  },
  {
    module: 'Civil',
    formTypes: [
      { label: 'Civil Papers', record_type: 'civil_papers', parenttable: 'civil_papers' },
      { label: 'Civil Papers Receipt', record_type: 'civil_papers_receipt', parenttable: 'civil_papers', isReceipt: true },
      { label: 'Distress Warrant', record_type: 'distress_warrant', parenttable: 'distress_warrant' },
      { label: 'Distress Warrant Receipt', record_type: 'distress_warrant_receipt', parenttable: 'distress_warrant', isReceipt: true },
      { label: 'Execution', record_type: 'execution', parenttable: 'execution' },
      { label: 'Execution Receipt', record_type: 'execution_receipt', parenttable: 'execution', isReceipt: true },
      { label: 'Foreclosure', record_type: 'foreclosure', parenttable: 'foreclosure' },
      { label: 'Foreclosure Receipt', record_type: 'foreclosure_receipt', parenttable: 'foreclosure', isReceipt: true },
      { label: 'Garnishment', record_type: 'garnishment', parenttable: 'garnishment' },
      { label: 'Garnishment Receipt', record_type: 'garnishment_receipt', parenttable: 'garnishment', isReceipt: true },
      { label: 'Movable Seizures', record_type: 'movable_seizures', parenttable: 'movable_seizures' },
      { label: 'Movable Seizures Receipt', record_type: 'movable_seizures_receipt', parenttable: 'movable_seizures', isReceipt: true },
      { label: 'Real Estate Seizure', record_type: 'real_estate_seizure', parenttable: 'real_estate_seizure' },
      { label: 'Real Estate Seizure Receipt', record_type: 'real_estate_seizure_receipt', parenttable: 'real_estate_seizure', isReceipt: true },
    ],
  },
  {
    module: 'Courts',
    formTypes: [
      { label: 'Court Case', record_type: 'court_case', parenttable: 'court_case' },
      { label: 'Court Case Receipt', record_type: 'court_case_receipt', parenttable: 'court_case', isReceipt: true },
    ],
  },
  {
    module: 'Jail',
    formTypes: [
      { label: 'Bond Payments', record_type: 'bond_payments', parenttable: 'bond_payments' },
      { label: 'Bond Payments Receipt', record_type: 'bond_payments_receipt', parenttable: 'bond_payments', isReceipt: true },
      { label: 'Inmate Class', record_type: 'inmate_class', parenttable: 'inmate_class' },
      { label: 'Inmate (Jail Stay)', record_type: 'jail_stays', parenttable: 'jail_stays' },
      { label: 'Inmate Disciplinary Actions', record_type: 'inmate_disciplinary', parenttable: 'inmate_disciplinary' },
      { label: 'Inmate Transportation', record_type: 'inmate_transportation', parenttable: 'inmate_transportation' },
      { label: 'Inmate Work Shift', record_type: 'inmate_work_shift', parenttable: 'inmate_work_shift' },
      { label: 'Jail Incident Report', record_type: 'jail_incident', parenttable: 'jail_incident' },
    ],
  },
  {
    module: 'Organization Tracking',
    formTypes: [
      { label: 'Organization', record_type: 'organization', parenttable: 'organization' },
      { label: 'Organization Member', record_type: 'organization_member', parenttable: 'organization_member' },
    ],
  },
  {
    module: 'Personnel',
    formTypes: [
      { label: 'Personnel', record_type: 'personnel', parenttable: 'personnel' },
      { label: 'Position', record_type: 'position', parenttable: 'position' },
      { label: 'Training', record_type: 'training', parenttable: 'training' },
    ],
  },
  {
    module: 'Property/Evidence',
    formTypes: [
      { label: 'Intel Property / Evidence', record_type: 'intel_property', parenttable: 'intel_property' },
      { label: 'Property / Evidence', record_type: 'property', parenttable: 'property' },
    ],
  },
  {
    module: 'Prosecution Cases',
    formTypes: [
      { label: 'Prosecution Case', record_type: 'prosecution_case', parenttable: 'prosecution_case' },
    ],
  },
  {
    module: 'Records',
    formTypes: [
      { label: 'Parking Ticket', record_type: 'parking_ticket', parenttable: 'parking_ticket' },
      { label: 'Pawn Property', record_type: 'pawn_property', parenttable: 'pawn_property' },
      { label: 'Pistol Permit', record_type: 'pistol_permit', parenttable: 'pistol_permit' },
      { label: 'Protection Orders', record_type: 'protection_orders', parenttable: 'protection_orders' },
      { label: 'Sex Offender', record_type: 'sex_offender', parenttable: 'sex_offender' },
      { label: 'Warrant', record_type: 'warrant', parenttable: 'warrant' },
    ],
  },
];

export interface PSSPWidgetDefinition {
  widget: string;
  label: string;
  category: 'Text & Numbers' | 'Dates & Times' | 'Yes/No & Checkboxes' | 'Dropdowns & Lists' | 'System & Record Data' | 'Layout & Signatures';
  description: string;
  supportsPdfFieldMap?: boolean;
  defaultAdditionalInfo?: string | null;
  defaultSubtype?: string | null;
}

export const PSSP_WIDGETS: PSSPWidgetDefinition[] = [
  // Text & Numbers
  { widget: 'zlineedit', label: 'Single-Line Text', category: 'Text & Numbers', description: 'Short text input box' },
  { widget: 'ztextedit', label: 'Multi-Line Text / Narrative', category: 'Text & Numbers', description: 'Large text area for comments or narratives' },
  { widget: 'zspinbox', label: 'Whole Number (Integer)', category: 'Text & Numbers', description: 'Numeric integer spinner' },
  { widget: 'zfloatedit', label: 'Decimal Number', category: 'Text & Numbers', description: 'Floating-point numeric input' },
  { widget: 'zmoneyedit', label: 'Currency / Money', category: 'Text & Numbers', description: 'Dollar amount input' },

  // Dates & Times
  { widget: 'zdateedit', label: 'Date', category: 'Dates & Times', description: 'Calendar date picker' },
  { widget: 'zdatetimeedit', label: 'Date & Time', category: 'Dates & Times', description: 'Date and time selector' },

  // Yes/No & Checkboxes
  { widget: 'yesnochk', label: 'Checkbox (Yes/No)', category: 'Yes/No & Checkboxes', description: 'Single boolean checkbox' },
  { widget: 'yesnochk_altdisplay', label: 'Checkbox (Alt Display)', category: 'Yes/No & Checkboxes', description: 'Checkbox with custom/alternate display label' },
  { widget: 'yesnocbo', label: 'Yes/No Dropdown', category: 'Yes/No & Checkboxes', description: 'Dropdown with Yes / No options' },
  { widget: 'yesnocbolineedit', label: 'Yes/No + Explanation', category: 'Yes/No & Checkboxes', description: 'Yes/No dropdown paired with a text explanation field' },

  // Dropdowns & Lists
  { widget: 'cbocustom', label: 'Dropdown - Custom', category: 'Dropdowns & Lists', description: 'Custom agency-defined dropdown list', supportsPdfFieldMap: true },
  { widget: 'cbostandard', label: 'Dropdown - Standard', category: 'Dropdowns & Lists', description: 'PSSP standard code table dropdown', supportsPdfFieldMap: true },
  { widget: 'cbopersonnel', label: 'Personnel Dropdown', category: 'Dropdowns & Lists', description: 'Select an officer or system user', defaultAdditionalInfo: 'all_users' },
  { widget: 'zcomboitemlist', label: 'Multi-Select List', category: 'Dropdowns & Lists', description: 'Multi-select dropdown list', supportsPdfFieldMap: true, defaultSubtype: 'cbopersonnel', defaultAdditionalInfo: 'all_users' },

  // System & Record Data
  { widget: 'zlabel', label: 'Data Item (System Pull)', category: 'System & Record Data', description: 'Auto-pulls a read-only value from the parent record (e.g. Case #, CFS Date/Time)' },
  { widget: 'cborecorddata', label: 'Record Data Selector', category: 'System & Record Data', description: 'Select related record data (e.g. Offenses, Vehicles)', defaultAdditionalInfo: 'offenses' },
  { widget: 'znamewidgetpersonbusiness', label: 'Name - Person/Business', category: 'System & Record Data', description: 'Recommended for all name-related items (auto-maps demographics)', supportsPdfFieldMap: true, defaultSubtype: 'cborecorddata', defaultAdditionalInfo: 'address,place_of_birth,build,complexion,dob,ethnicity,eyecolor,haircolor,height,occupation,id_oln,phones,race,sex,id_ssn,weight' },
  { widget: 'zaddresswidget', label: 'Address', category: 'System & Record Data', description: 'Structured street/city/state/zip address block' },

  // Layout & Signatures
  { widget: 'header', label: 'Section Header', category: 'Layout & Signatures', description: 'Visual section divider / heading' },
  { widget: 'signaturewidget', label: 'Signature', category: 'Layout & Signatures', description: 'Electronic signature capture with optional date', defaultAdditionalInfo: 'include_date' },
];

export const COMMON_DATA_ITEMS: { label: string; path: string; module: string }[] = [
  { label: 'Case Number', path: 'cases.case_number', module: 'Cases' },
  { label: 'Incident Report #', path: 'cases.incident_number', module: 'Cases' },
  { label: 'Arrest / Incident Location', path: 'cases.case_cfs.casesid.incident_addressesid.fulladdress', module: 'Cases' },
  { label: 'Reported Date/Time', path: 'cases.reported_date', module: 'Cases' },
  { label: 'Primary Offense', path: 'cases.primary_offense', module: 'Cases' },
  { label: 'CFS #', path: 'cfs.cfs_number', module: 'CAD' },
  { label: 'CFS Date/Time', path: 'cfs.cfs_datetime', module: 'CAD' },
  { label: 'Entered Date/Time', path: 'cfs.entered_datetime', module: 'CAD' },
  { label: 'Dispatcher', path: 'cfs.dispatcher', module: 'CAD' },
  { label: 'Primary Incident Code', path: 'cfs.primary_incident_code', module: 'CAD' },
  { label: 'Inmate Name', path: 'inmate.full_name', module: 'Jail' },
  { label: 'Booking Number', path: 'inmate.booking_number', module: 'Jail' },
  { label: 'Personnel Full Name', path: 'personnel.full_name', module: 'Personnel' },
  { label: 'Badge / ID Number', path: 'personnel.badge_number', module: 'Personnel' },
];

export interface WidgetSubtagOption {
  subtag: string;
  label: string;
}

/**
 * Valid PSSP parent.subtag child tags observed across official PSSP exports.
 * Example: parent tag "1" -> Word/Excel "{1.dob}", "{1.age}" | PDF "1.dob", "1.age" (no brackets).
 */
export const WIDGET_SUBTAGS: Record<string, WidgetSubtagOption[]> = {
  znamewidgetpersonbusiness: [
    { subtag: 'name', label: 'Full Name' },
    { subtag: 'first_middle_last_name', label: 'First Middle Last Name' },
    { subtag: 'dob', label: 'Date of Birth (DOB)' },
    { subtag: 'age', label: 'Age' },
    { subtag: 'address', label: 'Full Address' },
    { subtag: 'street', label: 'Street Address' },
    { subtag: 'city', label: 'City' },
    { subtag: 'state', label: 'State' },
    { subtag: 'zip', label: 'ZIP Code' },
    { subtag: 'phones', label: 'Phone Number(s)' },
    { subtag: 'id_ssn', label: 'SSN' },
    { subtag: 'id_oln', label: "Driver's License (OLN)" },
    { subtag: 'race', label: 'Race' },
    { subtag: 'sex', label: 'Sex' },
    { subtag: 'ethnicity', label: 'Ethnicity' },
    { subtag: 'height', label: 'Height' },
    { subtag: 'weight', label: 'Weight' },
    { subtag: 'eyecolor', label: 'Eye Color' },
    { subtag: 'haircolor', label: 'Hair Color' },
    { subtag: 'build', label: 'Build' },
    { subtag: 'complexion', label: 'Complexion' },
    { subtag: 'occupation', label: 'Occupation' },
    { subtag: 'place_of_birth', label: 'Place of Birth' },
  ],
  zaddresswidget: [
    { subtag: 'fulladdress', label: 'Full Address' },
    { subtag: 'street', label: 'Street' },
    { subtag: 'city', label: 'City' },
    { subtag: 'state', label: 'State' },
    { subtag: 'zip', label: 'ZIP Code' },
  ],
  signaturewidget: [
    { subtag: 'signature', label: 'Signature Image' },
    { subtag: 'date', label: 'Date Signed' },
    { subtag: 'datetime', label: 'Date & Time Signed' },
  ],
  cborecorddata: [
    { subtag: 'offense', label: 'Offense Description' },
    { subtag: 'statute', label: 'Statute / Code' },
  ],
  cbopersonnel: [
    { subtag: 'name', label: 'Personnel Name' },
    { subtag: 'lastfirstname', label: 'Last, First Name' },
    { subtag: 'badge', label: 'Badge Number' },
  ],
  zdatetimeedit: [
    { subtag: 'date', label: 'Date Only' },
    { subtag: 'time', label: 'Time Only' },
  ],
};

export function getSubtagsForWidget(widget: string): WidgetSubtagOption[] {
  return WIDGET_SUBTAGS[widget] || [];
}

export function formatTemplateTag(tag: string, isPdf: boolean, subtag?: string): string {
  const full = subtag ? `${tag}.${subtag}` : tag;
  return isPdf ? full : `{${full}}`;
}

export function sanitizeTag(input: string, forPdf = false): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[\[\]{}()]/g, '')
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!cleaned) return 'field';
  return forPdf ? cleaned : cleaned;
}

export function findModuleForRecordType(recordType: string): { module: string; formTypeLabel: string } {
  for (const mod of PSSP_MODULES) {
    const match = mod.formTypes.find((ft) => ft.record_type === recordType);
    if (match) return { module: mod.module, formTypeLabel: match.label };
  }
  return { module: 'Cases', formTypeLabel: 'Case' };
}
