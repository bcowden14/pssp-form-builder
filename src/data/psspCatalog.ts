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
      { label: 'CFS (CAD Incident)', record_type: 'cad_incidents', parenttable: 'cad_incidents' },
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
  { widget: 'sequenceLineEdit', label: 'Auto-Sequence Number', category: 'Text & Numbers', description: 'Pro Suite auto-incrementing record sequence' },

  // Dates & Times
  { widget: 'zdateedit', label: 'Date', category: 'Dates & Times', description: 'Calendar date picker (supports .month, .day, .year)' },
  { widget: 'zdatetimeedit', label: 'Date & Time', category: 'Dates & Times', description: 'Date and time selector (supports .date, .time)' },

  // Yes/No & Checkboxes
  { widget: 'yesnochk', label: 'Checkbox (Yes/No)', category: 'Yes/No & Checkboxes', description: 'Single boolean check box' },
  { widget: 'yesnochklineedit', label: 'Checkbox + Text Line', category: 'Yes/No & Checkboxes', description: 'Check box paired with an inline text explanation' },
  { widget: 'yesnochk_altdisplay', label: 'Checkbox (Alt Display)', category: 'Yes/No & Checkboxes', description: 'Check box with custom/alternate display label' },
  { widget: 'yesnocbo', label: 'Yes/No Dropdown', category: 'Yes/No & Checkboxes', description: 'Dropdown with Yes / No options' },
  { widget: 'yesnocbolineedit', label: 'Yes/No + Explanation', category: 'Yes/No & Checkboxes', description: 'Yes/No dropdown paired with a text explanation field' },

  // Dropdowns & Lists
  { widget: 'cbocustom', label: 'Dropdown - Custom', category: 'Dropdowns & Lists', description: 'Custom agency-defined dropdown list', supportsPdfFieldMap: true },
  { widget: 'cbostandard', label: 'Dropdown - Standard List', category: 'Dropdowns & Lists', description: 'Pro Suite built-in code table (Race, Sex, State, Offense, etc.)', supportsPdfFieldMap: true },
  { widget: 'cbopersonnel', label: 'Personnel / Officer Dropdown', category: 'Dropdowns & Lists', description: 'Select an officer or system user', defaultAdditionalInfo: 'all_users' },
  { widget: 'zcomboitemlist', label: 'Multi-Select List', category: 'Dropdowns & Lists', description: 'Multi-select dropdown list', supportsPdfFieldMap: true, defaultSubtype: 'cbopersonnel', defaultAdditionalInfo: 'all_users' },

  // System & Record Data
  { widget: 'zlabel', label: 'Data Item (System Pull)', category: 'System & Record Data', description: 'Auto-pulls a read-only value from the parent record (e.g. Case #, CFS #)' },
  { widget: 'cborecorddata', label: 'Record Data Selector', category: 'System & Record Data', description: 'Select related record data (e.g. Offenses from case)', defaultAdditionalInfo: 'offenses' },
  { widget: 'linktorecord', label: 'Link to CFS', category: 'System & Record Data', description: 'Links the form to a CAD Call for Service record' },
  { widget: 'znamewidgetpersonbusiness', label: 'Name - Person/Business', category: 'System & Record Data', description: 'Recommended for person or business records (auto-maps demographics)', supportsPdfFieldMap: true, defaultSubtype: null, defaultAdditionalInfo: 'address,dob' },
  { widget: 'znamewidgetperson', label: 'Name - Person Only', category: 'System & Record Data', description: 'Person record selector', supportsPdfFieldMap: true, defaultSubtype: null, defaultAdditionalInfo: 'address,dob' },
  { widget: 'znamewidgetbusiness', label: 'Name - Business Only', category: 'System & Record Data', description: 'Business record selector', defaultSubtype: null },
  { widget: 'zvehiclewidget', label: 'Vehicle Record', category: 'System & Record Data', description: 'Vehicle record (year, make, model, VIN, plate, color)' },
  { widget: 'zaddresswidget', label: 'Address', category: 'System & Record Data', description: 'Structured street/city/state/zip address block' },

  // Layout & Signatures
  { widget: 'header', label: 'Section Header', category: 'Layout & Signatures', description: 'Visual section divider / heading' },
  { widget: 'signaturewidget', label: 'Signature', category: 'Layout & Signatures', description: 'Electronic signature capture with optional date', defaultAdditionalInfo: 'include_date' },
];

export interface PSSPStandardList {
  id: string;
  name: string;
  info: string;
  cbo: string | null;
  def?: string;
}

/** Built-in Pro Suite standard lists verified across sample exports */
export const PSSP_STD_LISTS: PSSPStandardList[] = [
  { id: 'race', name: 'Race', info: 'races\tnull\tnull', cbo: null },
  { id: 'sex', name: 'Sex', info: 'sexes\tnull\tnull', cbo: null },
  { id: 'ethnicity', name: 'Ethnicity', info: 'ethnicities\tnull\tnull', cbo: null },
  { id: 'state', name: 'State', info: 'states\tnull\tnull', cbo: 'State' },
  { id: 'eyecolor', name: 'Eye Color', info: 'eyecolors\tcolor\tnull', cbo: 'Eye Color' },
  { id: 'haircolor', name: 'Hair Color', info: 'haircolors\tdescription\tnull', cbo: 'Hair Color' },
  { id: 'rank', name: 'Rank', info: 'user_rank_types\tdescription\tnull', cbo: 'Ranks' },
  { id: 'jobtitle', name: 'Personnel Job Title', info: 'user_job_titles\tnull\tcommon_entries', cbo: 'Personnel Job Title' },
  { id: 'offense', name: 'Offense / Charge', info: 'offenses\tnull\tnull', cbo: null, def: 'no_default' },
  { id: 'residency', name: 'Bias Profiling Residency', info: 'bias_profiling_residency_types\tcode\tnull', cbo: 'Bias Profiling Residency' },
  { id: 'evidence', name: 'Evidence Type Details', info: 'evidence_type_details\tdescription\tnull', cbo: 'Evidence Type Details' },
  { id: 'drugmeasure', name: 'Drug Measure', info: 'case_ecitation_codes,drug_measures\tdescription\tnull', cbo: null },
  { id: 'warrantcounty', name: 'Warrant County', info: 'warrant_county\tnull\tcommon_entries', cbo: 'Warrant County' },
];

/** Verified Pro Suite system data items (zlabel additional_widget_info paths) */
export const COMMON_DATA_ITEMS: { label: string; path: string; module: string }[] = [
  { label: 'Case Number', path: 'cases.casename', module: 'Cases' },
  { label: 'CFS Number (from Case)', path: 'cases.case_cfs.incidentname', module: 'Cases' },
  { label: 'Case Date', path: 'cases.case_datetime_date', module: 'Cases' },
  { label: 'Case Time', path: 'cases.case_datetime_time', module: 'Cases' },
  { label: 'Case End Date', path: 'cases.case_datetime_to_date', module: 'Cases' },
  { label: 'Reported Date', path: 'cases.reported_at_date', module: 'Cases' },
  { label: 'Reported Time', path: 'cases.reported_at_time', module: 'Cases' },
  { label: 'Incident Address (Full)', path: 'cases.incident_addressesid.fulladdress', module: 'Cases' },
  { label: 'Incident Street', path: 'cases.incident_addressesid.street', module: 'Cases' },
  { label: 'Incident City', path: 'cases.incident_addressesid.city', module: 'Cases' },
  { label: 'Incident State', path: 'cases.incident_addressesid.state', module: 'Cases' },
  { label: 'CFS Address (Full)', path: 'cases.case_cfs.addressesid.fulladdress', module: 'Cases' },
  { label: 'Incident Type', path: 'cases.case_cfs.incident_code.description', module: 'Cases' },
  { label: 'Incident Code Description', path: 'cases.incident_codesid.description', module: 'Cases' },
  { label: 'Offenses with Counts', path: 'cases.case_offenses_with_counts', module: 'Cases' },
  { label: 'Type of Report', path: 'cases.case_investigation_typesid.description', module: 'Cases' },
  { label: 'Primary Narrative', path: 'cases.case_narrative_type_1.case_narrative', module: 'Cases' },
  { label: 'Report Area / Zone', path: 'cases.case_zonesid.description', module: 'Cases' },
  { label: 'Primary Officer (Last, First)', path: 'cases.primaryofficer.lastfirstname', module: 'Cases' },
  { label: 'Primary Officer (First Last)', path: 'cases.primaryofficer.firstlastname', module: 'Cases' },
  { label: 'Primary Officer Badge', path: 'cases.primaryofficer.callnum', module: 'Cases' },
  { label: 'Primary Officer Unit', path: 'cases.primaryofficer.cad_unit', module: 'Cases' },
  { label: 'Primary Officer Rank', path: 'cases.primaryofficer.job_title', module: 'Cases' },
  { label: 'Primary Officer Agency', path: 'cases.primaryofficer.agenciesid.name', module: 'Cases' },
  { label: 'Agency ORI', path: 'cases.primaryofficer.agenciesid.ori', module: 'Cases' },
  { label: 'Agency Phone', path: 'cases.primaryofficer.agenciesid.phone', module: 'Cases' },
  { label: 'CFS Number', path: 'cad_incidents.incidentname', module: 'CAD' },
  { label: 'CFS Reported Date/Time', path: 'cad_incidents.incident_date_from', module: 'CAD' },
  { label: 'CFS Incident Address', path: 'cad_incidents.addressesid.fulladdress', module: 'CAD' },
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
    { subtag: 'first_last_name', label: 'First Last Name' },
    { subtag: 'first_middle_last_name', label: 'First Middle Last Name' },
    { subtag: 'first_name', label: 'First Name' },
    { subtag: 'last_first_name', label: 'Last, First Name' },
    { subtag: 'full_name', label: 'Full Name' },
    { subtag: 'name', label: 'Name' },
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
  znamewidgetperson: [
    { subtag: 'name', label: 'Full Name' },
    { subtag: 'dob', label: 'Date of Birth (DOB)' },
    { subtag: 'age', label: 'Age' },
    { subtag: 'address', label: 'Full Address' },
    { subtag: 'street', label: 'Street' },
    { subtag: 'city', label: 'City' },
    { subtag: 'state', label: 'State' },
    { subtag: 'zip', label: 'ZIP Code' },
    { subtag: 'id_ssn', label: 'SSN' },
    { subtag: 'phones', label: 'Phone Number(s)' },
  ],
  znamewidgetbusiness: [
    { subtag: 'name', label: 'Business Name' },
    { subtag: 'street', label: 'Street' },
    { subtag: 'city', label: 'City' },
    { subtag: 'state', label: 'State' },
    { subtag: 'zip', label: 'ZIP Code' },
    { subtag: 'phones', label: 'Phone Number(s)' },
  ],
  zvehiclewidget: [
    { subtag: 'year', label: 'Year' },
    { subtag: 'make', label: 'Make' },
    { subtag: 'model', label: 'Model' },
    { subtag: 'color_1', label: 'Color' },
    { subtag: 'plate_#', label: 'License Plate #' },
    { subtag: 'plate_state', label: 'Plate State' },
    { subtag: 'vin', label: 'VIN' },
    { subtag: 'plate_expires', label: 'Plate Expiration' },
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
  zdateedit: [
    { subtag: 'month', label: 'Month' },
    { subtag: 'day', label: 'Day' },
    { subtag: 'year', label: 'Year' },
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

export const US_STATES: { code: string; name: string }[] = [
  { code: 'AL', name: 'Alabama' }, { code: 'AK', name: 'Alaska' }, { code: 'AZ', name: 'Arizona' },
  { code: 'AR', name: 'Arkansas' }, { code: 'CA', name: 'California' }, { code: 'CO', name: 'Colorado' },
  { code: 'CT', name: 'Connecticut' }, { code: 'DE', name: 'Delaware' }, { code: 'DC', name: 'District of Columbia' },
  { code: 'FL', name: 'Florida' }, { code: 'GA', name: 'Georgia' }, { code: 'HI', name: 'Hawaii' },
  { code: 'ID', name: 'Idaho' }, { code: 'IL', name: 'Illinois' }, { code: 'IN', name: 'Indiana' },
  { code: 'IA', name: 'Iowa' }, { code: 'KS', name: 'Kansas' }, { code: 'KY', name: 'Kentucky' },
  { code: 'LA', name: 'Louisiana' }, { code: 'ME', name: 'Maine' }, { code: 'MD', name: 'Maryland' },
  { code: 'MA', name: 'Massachusetts' }, { code: 'MI', name: 'Michigan' }, { code: 'MN', name: 'Minnesota' },
  { code: 'MS', name: 'Mississippi' }, { code: 'MO', name: 'Missouri' }, { code: 'MT', name: 'Montana' },
  { code: 'NE', name: 'Nebraska' }, { code: 'NV', name: 'Nevada' }, { code: 'NH', name: 'New Hampshire' },
  { code: 'NJ', name: 'New Jersey' }, { code: 'NM', name: 'New Mexico' }, { code: 'NY', name: 'New York' },
  { code: 'NC', name: 'North Carolina' }, { code: 'ND', name: 'North Dakota' }, { code: 'OH', name: 'Ohio' },
  { code: 'OK', name: 'Oklahoma' }, { code: 'OR', name: 'Oregon' }, { code: 'PA', name: 'Pennsylvania' },
  { code: 'RI', name: 'Rhode Island' }, { code: 'SC', name: 'South Carolina' }, { code: 'SD', name: 'South Dakota' },
  { code: 'TN', name: 'Tennessee' }, { code: 'TX', name: 'Texas' }, { code: 'UT', name: 'Utah' },
  { code: 'VT', name: 'Vermont' }, { code: 'VA', name: 'Virginia' }, { code: 'WA', name: 'Washington' },
  { code: 'WV', name: 'West Virginia' }, { code: 'WI', name: 'Wisconsin' }, { code: 'WY', name: 'Wyoming' },
];

export function getEffectiveFormState(record: { state?: string; name: string }): string {
  if (record.state && record.state.trim()) return record.state.trim();
  const lower = (record.name || '').toLowerCase();
  for (const st of US_STATES) {
    if (lower.includes(st.name.toLowerCase())) return st.name;
  }
  if (/\bksor\b/i.test(record.name)) return 'Kansas';
  return 'Unassigned / General';
}

