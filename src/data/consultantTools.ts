export interface ConsultantToolMeta {
  id:
    | 'proqa'
    | 'dropdowns'
    | 'cfgh'
    | 'pdis'
    | 'signin'
    | 'doclib'
    | 'addr'
    | 'letterhead'
    | 'imcconversion';
  title: string;
  shortTitle: string;
  description: string;
  status: 'active' | 'beta';
  category: 'Configuration' | 'Imports & Conversion' | 'Branding' | 'Reference';
}

export const CONSULTANT_TOOLS: ConsultantToolMeta[] = [
  {
    id: 'proqa',
    title: 'ProQA Incident Code Generator',
    shortTitle: 'ProQA Codes',
    description:
      'Combine ProQA Police, Fire, and Medical incident codes into one import-ready list with the agency ORI.',
    status: 'active',
    category: 'Configuration',
  },
  {
    id: 'dropdowns',
    title: 'Standard Dropdown Lists',
    shortTitle: 'Dropdown Lists',
    description:
      'Pick a standard dropdown list (including 50-state OLN classes), preview it, and download the CSV for Pro Suite.',
    status: 'active',
    category: 'Configuration',
  },
  {
    id: 'cfgh',
    title: 'Config Helpers',
    shortTitle: 'Config Helpers',
    description:
      'Quick configuration utilities and formatting helpers for Public Safety Suite Pro deployments.',
    status: 'active',
    category: 'Configuration',
  },
  {
    id: 'pdis',
    title: 'Permission Tool',
    shortTitle: 'Permissions',
    description:
      'Search, review, and map Public Safety Suite Pro permissions by module and role.',
    status: 'beta',
    category: 'Configuration',
  },
  {
    id: 'doclib',
    title: 'Document Library',
    shortTitle: 'Document Library',
    description:
      'Browse and search 22 official Public Safety Suite Pro user and configuration guides.',
    status: 'active',
    category: 'Reference',
  },
  {
    id: 'addr',
    title: 'Common Address Import',
    shortTitle: 'Address Import',
    description:
      'Prepare, validate, and format agency common address files for clean Pro Suite import.',
    status: 'active',
    category: 'Imports & Conversion',
  },
  {
    id: 'imcconversion',
    title: 'IMC to Pro Conversion',
    shortTitle: 'IMC to Pro',
    description:
      'Turn data files from an IMC agency into import-ready files for Public Safety Suite Pro.',
    status: 'beta',
    category: 'Imports & Conversion',
  },
  {
    id: 'letterhead',
    title: 'Letterhead Generator',
    shortTitle: 'Letterhead',
    description:
      'Build or convert agency letterheads from a seal, badge, image, or PDF in both 300 ppi Pro Suite import sizes.',
    status: 'beta',
    category: 'Branding',
  },
  {
    id: 'signin',
    title: 'Sign-In Screen Generator',
    shortTitle: 'Sign-In Screen',
    description:
      'Generate branded agency sign-in screen graphics sized for Public Safety Suite Pro.',
    status: 'beta',
    category: 'Branding',
  },
];
