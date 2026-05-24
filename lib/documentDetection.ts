export type LegalScope = 'de' | 'at' | 'ch' | 'fr' | 'it' | 'es' | 'pl' | 'nl' | 'uk' | 'us' | 'ca' | 'jp' | 'be' | 'se' | 'dk' | 'ie' | 'lu' | 'sg' | 'au' | 'eu' | 'cross' | 'eu-all';

export interface DetectionResult {
  scope: LegalScope;
  industry: 'finance' | 'health' | 'general';
  docType: string;
  laws: string[];
}

const CH_KW  = ['schweiz', 'swiss', 'chf', 'swissmedic', 'hmg', 'finma', 'kanton', 'zürich', 'basel', 'genf', 'bern', 'eidgenöss', 'fidleg', 'finig'];
const DE_KW  = ['deutschland', 'bafin', 'dsgvo', 'gwg', 'kwg', 'wphg', 'bundesanstalt', 'bundesrepublik', 'mifid', 'bdsg', 'bundesbank', 'finanzmarkt'];
const AT_KW  = ['österreich', 'austria', 'wien', 'fma', 'wag 2018', 'bwg', 'fm-gwg', 'ages', 'dsb', 'rtr', 'wko', 'bmj', 'bmsgpk', 'kschg', 'uwg österreich', 'gewo', 'oesterreich'];
const FR_KW  = ['france', 'français', 'francais', 'cnil', 'rgpd', 'amf', 'acpr', 'ansm', 'légifrance', 'legifrance', 'toubon', 'évin', 'evin', 'autorité des marchés'];
const IT_KW  = ['italia', 'italiano', 'agcm', 'consob', 'aifa', 'garante', 'codice del consumo', 'tuf', 'banca d\'italia', 'ivass'];
const ES_KW  = ['españa', 'español', 'cnmv', 'aepd', 'aemps', 'autocontrol', 'lopdgdd', 'boe', 'publicidad', 'banco de españa'];
const PL_KW  = ['polska', 'polish', 'poland', 'uodo', 'knf', 'urpl', 'uokik', 'giif', 'nadzór finansowy', 'rodo'];
const NL_KW  = ['nederland', 'netherlands', 'dutch', 'afm', 'dnb', 'wft', 'wwft', 'avg uitvoeringswet', 'autoriteit persoonsgegevens', 'cbg', 'nza', 'igj', 'acm', 'telecommunicatiewet', 'mededingingswet', 'geneesmiddelenwet', 'nederlandsche bank'];
const UK_KW  = ['united kingdom', 'england', 'britain', 'british', 'fca', 'pra', 'fsma', 'mlr 2017', 'poca', 'samla', 'ico', 'mhra', 'abpi', 'cma', 'ofsi', 'hmrc', 'smcr', 'bribery act', 'consumer duty', 'uk gdpr', 'ncsc', 'nca'];
const US_KW  = ['united states', 'usa', 'u.s.', 'american', 'sec ', 'finra', 'cftc', 'fdic', 'sox', 'sarbanes', 'dodd-frank', 'bsa ', 'fincen', 'fcpa', 'glba', 'cfpb', 'ccpa', 'hipaa', 'fda ', '21 cfr', 'phrma', 'naic', 'sherman act', 'ftc ', 'sec.gov', 'irs'];
const CA_KW  = ['canada', 'canadian', 'kanada', 'osfi', 'fcac', 'fintrac', 'pipeda', 'phipa', 'pcmltfa', 'health canada', 'paab', 'osc ', 'amf québec', 'competition bureau', 'bank act canada', 'cra ', 'rcmp', 'ontario securities', 'alberta securities', 'cppa ', 'imc code'];
const JP_KW  = ['japan', 'japanese', 'nippon', 'fsa japan', '金融庁', 'fiea', 'pmda', 'mhlw', 'jftc', 'appi', 'jpma', 'jafic', 'ppc japan', 'tokyo stock exchange', 'tse ', 'bank of japan', 'boj ', 'nisa ', 'yakka', '薬機法', 'pmd act'];
const BE_KW  = ['belgien', 'belgique', 'belgië', 'belgium', 'belgian', 'fsma', 'nbb ', 'ctif-cfi', 'ctif ', 'famhp', 'afmps', 'nihdi', 'riziv', 'pharmabe', 'pharma.be', 'bemedtech', 'apd ', 'gba ', 'bca ', 'bma ', 'wbem', 'nationale bank van belgië'];
const SE_KW  = ['sverige', 'sweden', 'swedish', 'schweden', 'finansinspektionen', 'läkemedelsverket', 'riksbank', 'riksgälden', 'imy ', 'konkurrensverket', 'kkv ', 'tlv ', 'lif ', 'ler ', 'ivo ', 'mpa sweden', 'penningtvättslagen', 'konsumentombudsmannen', 'dataskyddslagen', 'patientdatalagen'];
const DK_KW  = ['danmark', 'denmark', 'danish', 'dänemark', 'finanstilsynet', 'datatilsynet', 'lægemiddelstyrelsen', 'dkma', 'hvidvaskloven', 'kapitalmarkedsloven', 'konkurrenceloven', 'markedsføringsloven', 'databeskyttelsesloven', 'kfst', 'lif denmark', 'medicinrådet', 'amgros', 'pengeinstitutankenævnet', 'erhvervsstyrelsen'];
const IE_KW  = ['ireland', 'irish', 'irland', 'irisch', 'central bank of ireland', 'cbi ireland', 'hpra', 'dpc ireland', 'data protection commission', 'ccpc', 'ipha', 'sear ', 'iaf ', 'consumer protection code', 'hvidvaskloven', 'garda síochána', 'companies registration office', 'ncpe', 'hse ireland', 'financial services ireland'];
const LU_KW  = ['luxembourg', 'luxemburg', 'luxembourgish', 'luxemburgisch', 'cssf', 'bcl ', 'cnpd', 'caa luxembourg', 'commissariat aux assurances', 'lsf luxemburg', 'ucits luxembourg', 'aifm luxembourg', 'raif', 'sicar', 'sicav', 'sif luxembourg', 'conseil de la concurrence', 'direction de la santé', 'loi sur le secteur financier'];
const SG_KW  = ['singapore', 'singapur', 'singaporean', 'mas singapore', 'monetary authority of singapore', 'pdpa', 'pdpc', 'hsa singapore', 'health sciences authority', 'cccs', 'sfa singapore', 'faa singapore', 'psa singapore', 'cdsa', 'stro ', 'banking act singapore', 'insurance act singapore', 'sgx ', 'dpt service', 'payment services act'];
const AU_KW  = ['australia', 'australien', 'australian', 'apra ', 'asic ', 'austrac', 'tga ', 'oaic', 'accc', 'rba australia', 'corporations act', 'aml/ctf act', 'privacy act 1988', 'therapeutic goods', 'medicines australia', 'afsl', 'asx ', 'superannuation', 'far australia', 'banking act 1959'];
const EU_KW  = ['mifid ii', 'mifir', 'crd iv', 'crr ', 'solvency ii', 'aifmd', 'ucits', 'psd2', 'dora ', 'eu ai act', 'mar ', 'priips', 'amld6', 'amla ', 'dsgvo', 'gdpr', 'nis2 ', 'ema ', 'mdr ', 'ivdr', 'gcp ', 'gmp ', 'gvp ', 'efpia', 'csrd', 'csddd', 'esma', 'eba ', 'eiopa', 'edpb', 'eu-weite', 'eu-weit', 'european medicines', 'eudravigilance'];
const FIN_KW = ['finanz', 'kredit', 'bank', 'depot', 'investment', 'versicherung', 'berater', 'provision', 'fonds', 'wertpapier', 'anlage', 'darlehen', 'zahlung', 'meldepflicht', 'finance', 'financi', 'banking', 'assurance', 'investiss'];
const HEA_KW = ['patient', 'arzneimittel', 'medizinprodukt', 'klinik', 'pharma', 'heilmittel', 'zulassung', 'klinisch', 'diagnose', 'therapie', 'arzt', 'medizin', 'ce-kennzeichnung', 'medicament', 'santé', 'farmac', 'pharmaceutical', 'médicament'];

const LAWS: Record<LegalScope, Record<string, string[]>> = {
  eu: {
    finance: ['MiFID II / MiFIR', 'CRD IV / CRR (Basel III)', 'Solvency II', 'AIFMD', 'UCITS', 'PSD2', 'DORA', 'MAR', 'PRIIPs', 'AMLD6 / AMLA'],
    health:  ['EMA / Zentralisiertes Verfahren', 'MDR (EU 2017/745)', 'IVDR (EU 2017/746)', 'GCP / GMP / GVP', 'Clinical Trials Regulation EU 536/2014', 'EFPIA Code'],
    general: ['DSGVO / GDPR (EU 2016/679)', 'NIS2', 'EU AI Act', 'CSRD (ESRS)', 'CSDDD'],
  },
  au: {
    finance: ['APRA Prudential Standards', 'Banking Act 1959', 'ASIC / Corporations Act 2001 (Chapter 7)', 'AML/CTF Act 2006', 'Financial Accountability Regime (FAR)', 'AUSTRAC Reporting'],
    health:  ['Therapeutic Goods Act 1989', 'TGA Advertising Code 2021', 'Medicines Australia Code (18th Ed.)', 'ARTG Registration', 'TGA GMP Requirements'],
    general: ['Privacy Act 1988 / APPs', 'OAIC / NDB Scheme', 'Competition and Consumer Act 2010 (CCA)', 'Australian Consumer Law (ACL)', 'ACCC Enforcement'],
  },
  sg: {
    finance: ['MAS (Monetary Authority of Singapore)', 'Banking Act 1970 (Cap. 19)', 'Securities and Futures Act (SFA)', 'Financial Advisers Act (FAA)', 'Payment Services Act 2019 (PSA)', 'MAS Notice 626 (AML/CFT)', 'CDSA (Geldwäsche)'],
    health:  ['Health Products Act (HPA)', 'Health Products (Therapeutic Products) Regulations 2016', 'Medicines Act (Cap. 176)', 'Healthcare Services Act (HCSA)', 'HSA Advertising Rules'],
    general: ['PDPA 2012 (+ 2020 Amendment)', 'PDPC Enforcement', 'Competition Act 2004 (Cap. 50B)', 'CCCS Guidelines'],
  },
  lu: {
    finance: ['CSSF (Luxemburg)', 'Loi sur le Secteur Financier (LSF)', 'AML Law 12.11.2004', 'UCITS Law 2010 (Loi 17.12.2010)', 'AIFM Law 2013 (Loi 12.07.2013)', 'MiFID II via LSF'],
    health:  ['Direction de la Santé', 'Loi du 4 août 1975 (Arzneimittelgesetz)', 'EU-Pharmarecht (direkt anwendbar)', 'MDR/IVDR-Marktüberwachung'],
    general: ['DSGVO / Loi du 1er août 2018', 'CNPD Enforcement', 'Law of 23 October 2011 (Wettbewerbsgesetz)', 'Conseil de la Concurrence'],
  },
  ie: {
    finance: ['Central Bank of Ireland (CBI)', 'Central Bank Act 1942', 'Criminal Justice (AML/CFT) Act 2010', 'Individual Accountability Framework (IAF)', 'SEAR', 'Consumer Protection Code (CPC)'],
    health:  ['HPRA Regulations', 'Medicinal Products (Control of Advertising) Regs 2007 (SI 541/2007)', 'Irish Medicines Board Act 1995', 'IPHA Code', 'NCPE HTA Framework'],
    general: ['DSGVO / Data Protection Acts 1988-2018', 'DPC Enforcement', 'Competition Act 2002', 'Competition (Amendment) Act 2022'],
  },
  dk: {
    finance: ['Finanstilsynet (DK)', 'Financial Business Act (LFV)', 'Hvidvaskloven (AML)', 'Capital Markets Act (Kapitalmarkedsloven)', 'Payment Services Act (Lov om betalinger)'],
    health:  ['Lægemiddelloven §§ 63-77', 'DKMA / Lægemiddelstyrelsen Vorschriften', 'Bekendtgørelse 1153/2017 (Pharmachwerbung)', 'Act on Medical Devices', 'LIF Code', 'Medicinrådet HTA'],
    general: ['DSGVO / Databeskyttelsesloven (2018)', 'Datatilsynet Enforcement', 'Konkurrenceloven', 'Markedsføringsloven (2017)'],
  },
  se: {
    finance: ['Finansinspektionen (FI)', 'Banking and Financing Business Act (Lag 2004:297)', 'Securities Market Act (Lag 2007:528)', 'Swedish AML Act (Penningtvättslagen)', 'Payment Services Act (Lag 2010:751)', 'Electronic Money Act (Lag 2011:755)'],
    health:  ['Läkemedelslagen (2015:315) Kap. 12', 'MPA / Läkemedelsverket Vorschriften', 'TLV Erstattungssystem', 'LIF/LER Code', 'Patient Data Act (PDL)', 'IVO Aufsichtsrecht'],
    general: ['DSGVO / Dataskyddslagen (2018:218)', 'IMY Enforcement', 'Konkurrenslagen (2008:579)', 'Marknadsföringslagen (2008:486)'],
  },
  be: {
    finance: ['FSMA (Belgien)', 'NBB Prudenzialvorschriften', 'AML-Gesetz 2017 Belgien', 'CTIF-CFI Meldepflichten', 'Financial Services and Markets Act 2002'],
    health:  ['FAMHP / AFMPS Vorschriften', 'Royal Decree 11/01/1993 (Pharmachwerbung)', 'NIHDI / RIZIV Erstattungsregeln', 'pharma.be Code', 'BeMedTech Code', 'Medical Devices Act 2020'],
    general: ['DSGVO / AVG (Belgien)', 'APD / GBA Enforcement', 'WBEM (Wettbewerbsgesetz)', 'BCA Enforcement'],
  },
  jp: {
    finance: ['FIEA (金融商品取引法)', 'Banking Act (銀行法)', 'FSA Guidelines', 'Payment Services Act', 'AML Act (犯罪収益移転防止法)', 'Foreign Exchange and Trade Act (FETA)'],
    health:  ['PMD Act (薬機法)', 'MHLW Advertising Standards', 'PMDA Regulations', 'JPMA Code', 'Health Insurance Act / NHI Drug Price'],
    general: ['APPI (個人情報保護法)', 'Antimonopoly Act (独占禁止法)', 'Act Against Unjustifiable Premiums (景品表示法)', 'JFTC Guidelines'],
  },
  ca: {
    finance: ['Bank Act Canada', 'OSFI Guidelines (B-20, CAR)', 'FCAC Vorschriften', 'PCMLTFA (AML)', 'FINTRAC', 'OSC Securities Act', 'AMF Québec'],
    health:  ['Food and Drugs Act Canada', 'Medical Devices Regulations', 'Health Canada Zulassung', 'IMC Code', 'PAAB Code', 'PHIPA Ontario'],
    general: ['PIPEDA', 'Competition Act Canada', 'Bill C-27 / CPPA', 'PHIPA'],
  },
  us: {
    finance: ['Securities Exchange Act 1934', 'Securities Act 1933', 'SOX (Sarbanes-Oxley)', 'BSA (Bank Secrecy Act)', 'Dodd-Frank Act', 'FCPA', 'FINRA Rules', 'GLBA Safeguards Rule', 'CFPB UDAAP'],
    health:  ['FDA Regulations (21 CFR Part 202)', 'HIPAA Privacy Rule', 'HIPAA Security Rule', '21 CFR Part 210/211 (GMP)', '21 CFR Part 820 (QSR)', 'PhRMA Code 2022', 'Sunshine Act (Open Payments)'],
    general: ['CCPA / CPRA', 'FTC Act Section 5 (UDAP)', 'Sherman Antitrust Act', 'FCPA', 'HIPAA', 'SOX'],
  },
  uk: {
    finance: ['FSMA 2000', 'FCA Consumer Duty PS22/9', 'SM&CR', 'MLR 2017 (AML)', 'UK MAR', 'UK MiFID II', 'Bribery Act 2010', 'SAMLA 2018', 'ECCTA 2023'],
    health:  ['Human Medicines Regulations 2012', 'ABPI Code 2024', 'MHRA Vorschriften', 'UK GDPR', 'UKCA Marking', 'NHS Act 2006'],
    general: ['UK GDPR', 'DPA 2018', 'Competition Act 1998', 'Bribery Act 2010', 'NIS Regulations 2018', 'DMCCA 2024'],
  },
  nl: {
    finance: ['Wft (Wet op het financieel toezicht)', 'Wwft (Geldwäsche NL)', 'AFM Vorschriften', 'DNB Prudenzialaufsicht', 'Sanctiewet 1977', 'IDD (NL Versicherungsvertrieb)'],
    health:  ['Geneesmiddelenwet', 'CGR Code (Arzneimittelwerbung)', 'Wmg (Gesundheitsmarkt)', 'Zvw (Krankenversicherung)', 'IGJ Vorschriften'],
    general: ['AVG / UAVG (DSGVO NL)', 'Mededingingswet (Wettbewerb)', 'Telecommunicatiewet (Cookies)', 'ACM Verbraucherschutz'],
  },
  at: {
    finance: ['FMA Vorschriften', 'WAG 2018 (Wertpapieraufsichtsgesetz)', 'BWG (Bankwesengesetz)', 'FM-GwG (Geldwäschegesetz Finanzmarkt)', 'VAG 2016 (Versicherungsaufsichtsgesetz)', 'BörseG (Börsegesetz)'],
    health:  ['AMG (Arzneimittelgesetz Österreich)', 'HWG-Ö (Heilmittelwerbegesetz Österreich)', 'MPG (Medizinproduktegesetz Österreich)', 'AGES Vorschriften', 'DSG (Datenschutzgesetz Österreich)'],
    general: ['DSG (Datenschutzgesetz Österreich)', 'UWG (Gesetz gegen unlauteren Wettbewerb)', 'KSchG (Konsumentenschutzgesetz)', 'ECG (E-Commerce-Gesetz)', 'FM-GwG (Geldwäschegesetz Finanzmarkt)'],
  },
  de: {
    finance: ['DSGVO', 'GwG', 'KWG', 'WpHG', 'MiFID II', 'BDSG', 'BaFin-Regulierung'],
    health:  ['DSGVO', 'BDSG', 'AMG', 'MDR', 'HeilMG'],
    general: ['DSGVO', 'BDSG', 'GwG'],
  },
  ch: {
    finance: ['DSG', 'FINMAG', 'FIDLEG', 'GwG (CH)', 'Bankengesetz'],
    health:  ['DSG', 'HMG', 'Swissmedic', 'MDR'],
    general: ['DSG', 'FINMAG'],
  },
  fr: {
    finance: ['AMF Vorschriften', 'LAB (Anti-Blanchiment)', 'ACPR Vorschriften', 'CNIL Richtlinien', 'MiFID II'],
    health:  ['CNIL Richtlinien', 'Code de la Santé Publique', 'Loi Évin', 'MDR'],
    general: ['CNIL Richtlinien', 'Loi Toubon', 'LAB (Anti-Blanchiment)'],
  },
  it: {
    finance: ['TUF (Testo Unico della Finanza)', 'CONSOB Vorschriften', 'Codice Privacy Italia', 'MiFID II'],
    health:  ['AIFA Vorschriften', 'Codice Privacy Italia', 'MDR'],
    general: ['Codice del Consumo', 'AGCM Vorschriften', 'Codice Privacy Italia'],
  },
  es: {
    finance: ['CNMV Vorschriften', 'LOPDGDD', 'MiFID II'],
    health:  ['AEMPS Vorschriften', 'LOPDGDD', 'MDR'],
    general: ['Ley General de Publicidad', 'LOPDGDD', 'Ley de Servicios Digitales'],
  },
  pl: {
    finance: ['KNF Vorschriften', 'UODO (Datenschutz Polen)', 'MiFID II'],
    health:  ['URPL Vorschriften', 'UODO (Datenschutz Polen)', 'MDR'],
    general: ['UODO (Datenschutz Polen)', 'UOKiK Vorschriften', 'Ustawa o zwalczaniu nieuczciwej konkurencji'],
  },
  cross: {
    finance: ['DSGVO', 'DSG', 'GwG', 'KWG', 'WpHG', 'MiFID II', 'FINMAG', 'FIDLEG', 'BaFin'],
    health:  ['DSGVO', 'DSG', 'AMG', 'HMG', 'MDR', 'Swissmedic', 'BDSG'],
    general: ['DSGVO', 'DSG', 'GwG', 'BDSG', 'FINMAG'],
  },
  'eu-all': {
    finance: ['DSGVO', 'MiFID II', 'DORA', 'AMF Vorschriften', 'TUF (Testo Unico della Finanza)', 'CNMV Vorschriften', 'KNF Vorschriften', 'KWG', 'GwG', 'LAB (Anti-Blanchiment)'],
    health:  ['DSGVO', 'MDR', 'AMG', 'Code de la Santé Publique', 'AIFA Vorschriften', 'AEMPS Vorschriften', 'URPL Vorschriften'],
    general: ['DSGVO', 'CNIL Richtlinien', 'LOPDGDD', 'Codice Privacy Italia', 'UODO (Datenschutz Polen)', 'Loi Toubon', 'EU AI Act', 'NIS2'],
  },
};

const DOC_TYPES: Record<LegalScope, Record<string, string>> = {
  eu:      { finance: 'EU-Finanzdokument (EU-weit)',        health: 'EU-Pharma/Medizinprodukte-Dokument',       general: 'EU-Compliance-Dokument' },
  au:      { finance: 'Australian Financial Document',      health: 'Australian Therapeutic Goods Document',    general: 'Australian Compliance Document' },
  sg:      { finance: 'Singapore Financial Document',       health: 'Singapore Pharma/Health Products Document', general: 'Singapore Compliance Document' },
  lu:      { finance: 'Luxemburgisches Finanz-Dokument',    health: 'Luxemburgisches Pharma/Gesundheitsdokument', general: 'Luxemburgisches Compliance-Dokument' },
  ie:      { finance: 'Irisches Finanz-Dokument',           health: 'Irisches Pharma/Gesundheitsdokument',      general: 'Irisches Compliance-Dokument' },
  dk:      { finance: 'Dänisches Finanz-Dokument',          health: 'Dänisches Pharma/Medizinprodukte-Dokument', general: 'Dänisches Compliance-Dokument' },
  se:      { finance: 'Schwedisches Finanz-Dokument',       health: 'Schwedisches Pharma/Gesundheitsdokument',  general: 'Schwedisches Compliance-Dokument' },
  be:      { finance: 'Belgisches Finanz-Dokument',         health: 'Belgisches Pharma/Medizinprodukte-Dokument', general: 'Belgisches Compliance-Dokument' },
  jp:      { finance: 'Japanese Financial Document',        health: 'Japanese Pharma/Medical Device Document', general: 'Japanese Compliance Document' },
  ca:      { finance: 'Canadian Financial Document',        health: 'Canadian Pharma/Healthcare Document', general: 'Canadian Compliance Document' },
  us:      { finance: 'US Financial/Securities Document',   health: 'US FDA/Pharma Document',            general: 'US Compliance Document' },
  uk:      { finance: 'UK Financial Document',              health: 'UK Pharma/Healthcare Document',     general: 'UK Compliance Document' },
  nl:      { finance: 'Niederländisches Finanz-Dokument',  health: 'Niederländisches Pharma-Dokument',  general: 'Niederländisches Compliance-Dokument' },
  at:      { finance: 'Österreichisches Finanz-Dokument',  health: 'Österreichisches Pharma-Dokument',  general: 'Österreichisches Compliance-Dokument' },
  de:      { finance: 'Deutscher Finanz-Vertrag',         health: 'Deutsches Pharma-Dokument',      general: 'Deutsches Compliance-Dokument' },
  ch:      { finance: 'Schweizer Finanz-Dokument',        health: 'Schweizer Pharma-Dokument',      general: 'Schweizer Compliance-Dokument' },
  fr:      { finance: 'Französisches Finanz-Dokument',    health: 'Französisches Pharma-Dokument',  general: 'Französisches Compliance-Dokument' },
  it:      { finance: 'Italienisches Finanz-Dokument',    health: 'Italienisches Pharma-Dokument',  general: 'Italienisches Compliance-Dokument' },
  es:      { finance: 'Spanisches Finanz-Dokument',       health: 'Spanisches Pharma-Dokument',     general: 'Spanisches Compliance-Dokument' },
  pl:      { finance: 'Polnisches Finanz-Dokument',       health: 'Polnisches Pharma-Dokument',     general: 'Polnisches Compliance-Dokument' },
  cross:   { finance: 'Cross-Border Finanz-Dokument',     health: 'Cross-Border Pharma-Dokument',   general: 'Cross-Border DE+CH Dokument' },
  'eu-all':{ finance: 'EU Cross-Border Finanz-Dokument',  health: 'EU Cross-Border Pharma-Dokument',general: 'EU Cross-Border Dokument' },
};

export function detectDocumentContext(text: string, filename = ''): DetectionResult {
  const src = (text + ' ' + filename).toLowerCase();

  const euScore  = EU_KW.filter(k  => src.includes(k)).length;
  const auScore  = AU_KW.filter(k  => src.includes(k)).length;
  const sgScore  = SG_KW.filter(k  => src.includes(k)).length;
  const luScore  = LU_KW.filter(k  => src.includes(k)).length;
  const ieScore  = IE_KW.filter(k  => src.includes(k)).length;
  const dkScore  = DK_KW.filter(k  => src.includes(k)).length;
  const seScore  = SE_KW.filter(k  => src.includes(k)).length;
  const beScore  = BE_KW.filter(k  => src.includes(k)).length;
  const jpScore  = JP_KW.filter(k  => src.includes(k)).length;
  const caScore  = CA_KW.filter(k  => src.includes(k)).length;
  const usScore  = US_KW.filter(k  => src.includes(k)).length;
  const ukScore  = UK_KW.filter(k  => src.includes(k)).length;
  const nlScore  = NL_KW.filter(k  => src.includes(k)).length;
  const atScore  = AT_KW.filter(k  => src.includes(k)).length;
  const deScore  = DE_KW.filter(k  => src.includes(k)).length;
  const chScore  = CH_KW.filter(k  => src.includes(k)).length;
  const frScore  = FR_KW.filter(k  => src.includes(k)).length;
  const itScore  = IT_KW.filter(k  => src.includes(k)).length;
  const esScore  = ES_KW.filter(k  => src.includes(k)).length;
  const plScore  = PL_KW.filter(k  => src.includes(k)).length;
  const finScore = FIN_KW.filter(k => src.includes(k)).length;
  const heaScore = HEA_KW.filter(k => src.includes(k)).length;

  const scores: [LegalScope, number][] = [
    ['eu', euScore], ['au', auScore], ['sg', sgScore], ['lu', luScore], ['ie', ieScore], ['dk', dkScore],
    ['se', seScore], ['be', beScore], ['jp', jpScore], ['ca', caScore], ['us', usScore],
    ['uk', ukScore], ['nl', nlScore], ['at', atScore], ['de', deScore], ['ch', chScore],
    ['fr', frScore], ['it', itScore], ['es', esScore], ['pl', plScore],
  ];
  scores.sort((a, b) => b[1] - a[1]);

  let scope: LegalScope;
  if (scores[0][1] === 0) {
    scope = 'de'; // default
  } else if (scores[0][1] === scores[1][1] && scores[1][1] > 0) {
    // tie between two countries → use cross or eu-all
    scope = (scores[0][0] === 'de' && scores[1][0] === 'ch') ? 'cross' : 'eu-all';
  } else {
    scope = scores[0][0];
  }

  const industry: 'finance' | 'health' | 'general' =
    finScore > heaScore && finScore >= 2 ? 'finance' :
    heaScore > finScore && heaScore >= 2 ? 'health'  : 'general';

  return {
    scope,
    industry,
    docType: DOC_TYPES[scope][industry],
    laws:    LAWS[scope][industry],
  };
}

export function getLawsForScope(scope: LegalScope, industry: 'finance' | 'health' | 'general'): string[] {
  return LAWS[scope]?.[industry] ?? LAWS[scope]?.['general'] ?? LAWS['de']['general'];
}

export const SCOPE_LABEL: Record<LegalScope, string> = {
  de:       'DE / Deutschland',
  at:       'AT / Österreich',
  nl:       'NL / Niederlande',
  uk:       'UK / Vereinigtes Königreich',
  us:       'US / USA',
  ca:       'CA / Kanada',
  jp:       'JP / Japan',
  be:       'BE / Belgien',
  se:       'SE / Schweden',
  dk:       'DK / Dänemark',
  ie:       'IE / Irland',
  lu:       'LU / Luxemburg',
  sg:       'SG / Singapur',
  au:       'AU / Australien',
  eu:       'EU / Europäische Union',
  ch:       'CH / Schweiz',
  fr:       'FR / Frankreich',
  it:       'IT / Italien',
  es:       'ES / Spanien',
  pl:       'PL / Polen',
  cross:    'DE + CH / Cross-Border',
  'eu-all': 'Cross-Border EU (alle Länder)',
};

export const SCOPE_PROMPT_LABEL: Record<LegalScope, string> = {
  de:       'Deutschland — DSGVO, GwG, KWG, WpHG, MiFID II, BDSG, BaFin',
  at:       'Österreich — DSG, FMA, WAG 2018, BWG, VAG 2016, FM-GwG, AMG, HWG-Ö, UWG, KSchG',
  nl:       'Niederlande — AVG/UAVG, Wft, Wwft, AFM, DNB, Geneesmiddelenwet, Mededingingswet, Telecommunicatiewet',
  uk:       'United Kingdom — UK GDPR, FSMA 2000, FCA Consumer Duty, SM&CR, MLR 2017, Bribery Act 2010, HMR 2012, ABPI Code 2024, Competition Act 1998',
  us:       'USA — CCPA, HIPAA, Securities Exchange Act, SOX, BSA, FCPA, FDA 21 CFR, PhRMA Code, Sherman Act, FTC Act, Dodd-Frank, GLBA',
  ca:       'Kanada — PIPEDA, PCMLTFA, Bank Act, OSFI, FINTRAC, Food and Drugs Act, IMC Code, Competition Act, OSC Securities Act',
  jp:       'Japan — APPI, FIEA, Banking Act, PMD Act (薬機法), JPMA Code, Antimonopoly Act, Payment Services Act, MHLW, PMDA',
  be:       'Belgien — DSGVO/AVG, FSMA, NBB, AML-Gesetz 2017, FAMHP, pharma.be Code, BeMedTech, Insurance Act, WBEM',
  se:       'Schweden — DSGVO/Dataskyddslagen, Finansinspektionen, Penningtvättslagen, Läkemedelslagen, TLV, LIF/LER Code, Konkurrenslagen, Marknadsföringslagen',
  dk:       'Dänemark — DSGVO/Databeskyttelsesloven, Finanstilsynet, Hvidvaskloven, Lægemiddelloven, DKMA, LIF Code, Medicinrådet, Konkurrenceloven, Markedsføringsloven',
  ie:       'Irland — DSGVO/Data Protection Acts, DPC, Central Bank of Ireland, CJA 2010 (AML), IAF/SEAR, CPC, HPRA, SI 541/2007, IPHA Code, Competition Act 2002',
  lu:       'Luxemburg — DSGVO/Loi 01.08.2018, CNPD, CSSF, LSF, AML Law 2004, UCITS Law 2010, AIFM Law 2013, CAA, Insurance Law 2015, Law 23.10.2011 (Wettbewerb)',
  sg:       'Singapur — PDPA 2012, PDPC, MAS, Banking Act, SFA, FAA, PSA 2019, MAS Notice 626 (AML), CDSA, HSA, Health Products Act, Insurance Act, Competition Act 2004',
  au:       'Australien — Privacy Act 1988/APPs, OAIC, APRA, Banking Act 1959, ASIC/Corporations Act, AML/CTF Act 2006, AUSTRAC, FAR, TGA, Therapeutic Goods Act, TGA Ad Code 2021, Medicines Australia Code, ACCC/CCA 2010',
  eu:       'EU — DSGVO/GDPR, NIS2, EU AI Act, CSRD/ESRS, CSDDD, MiFID II/MiFIR, CRD IV/CRR, Solvency II, AIFMD, UCITS, PSD2, DORA, MAR, PRIIPs, AMLD6/AMLA, EMA, MDR, IVDR, GxP, CTR EU 536/2014, EFPIA Code',
  ch:       'Schweiz — DSG, HMG, FINMAG, Swissmedic, GwG (CH), FIDLEG',
  fr:       'Frankreich — CNIL, Loi Évin, Loi Toubon, AMF, ACPR, Code de la Santé Publique',
  it:       'Italien — Codice del Consumo, TUF, AIFA, Codice Privacy, CONSOB, AGCM',
  es:       'Spanien — LOPDGDD, CNMV, Ley General de Publicidad, AEMPS, Ley de Servicios Digitales',
  pl:       'Polen — UODO, KNF, URPL, UOKiK, Wettbewerbsrecht',
  cross:    'Cross-Border DE + CH — Alle 15 Gesetze gleichzeitig',
  'eu-all': 'Cross-Border EU — DE + AT + CH + FR + IT + ES + PL — Alle 40+ Gesetze',
};
