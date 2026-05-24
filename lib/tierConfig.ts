export type Industry = 'finance' | 'health';

export interface Features {
  docsPerMonth: null;
  maxPages: null;
  auditMonths: null;
  aiCorrection: true;
  customGuidelines: true;
  allIndustries: true;
  allJurisdictions: true;
}

export const FEATURES: Features = {
  docsPerMonth:    null,
  maxPages:        null,
  auditMonths:     null,
  aiCorrection:    true,
  customGuidelines: true,
  allIndustries:   true,
  allJurisdictions: true,
};

export const INDUSTRY_LABELS: Record<Industry, { label: string; sub: string }> = {
  finance: { label: 'Finanz & Versicherung', sub: 'Banken, Versicherungen, Kapitalmarkt' },
  health:  { label: 'Gesundheit & Pharma',  sub: 'Kliniken, Pharma, Medizinprodukte' },
};
