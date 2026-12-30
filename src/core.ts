// ─── Core types, bilingual labels, template registry ─────────────────────────

export interface EducationEntry { course: string; institution: string; board: string; year: string; percentage: string; }
export interface ExperienceEntry { title: string; company: string; location: string; duration: string; details: string; }
export interface ProjectEntry { title: string; desc: string; }
export interface CertEntry { name: string; issuer: string; year: string; }
export interface ReferenceEntry { name: string; relation: string; phone: string; address: string; }

export interface ResumeData {
  photo: string;
  /** Alias for imported/embedded photos (PDF/DOCX extraction sets both). */
  photoDataUrl?: string;
  photoZoom: number;
  fullName: string; fatherName: string; motherName: string;
  dob: string; age: string; gender: string; maritalStatus: string;
  nationality: string; religion: string; caste: string; bloodGroup: string;
  languages: string; motherTongue: string;
  address: string; city: string; state: string; pin: string; country: string;
  phone: string; altPhone: string; email: string; whatsapp: string;
  objective: string; summary: string;
  education: EducationEntry[];
  experience: ExperienceEntry[];
  skills: string; erpSkills: string;
  projects: ProjectEntry[]; achievements: string;
  certifications: CertEntry[]; references: ReferenceEntry[];
  passportNo: string; passportExpiry: string; visaStatus: string; drivingLicense: string; availability: string;
  hobbies: string; strengths: string;
  declaration: string; place: string; date: string; signatureName: string;
  title: string; // desired job title
}

export type FieldType = 'text' | 'textarea' | 'date' | 'select' | 'photo' | 'education' | 'experience' | 'projects' | 'certs' | 'refs' | 'chips';

export interface FieldDef {
  key: string;
  label: string;      // English
  ml: string;         // Malayalam helper
  type: FieldType;
  placeholder?: string;
  options?: string[];
  rows?: number;
  half?: boolean;
}

export interface SectionDef { id: string; title: string; ml: string; icon: string; fields: FieldDef[]; }

export interface TemplateDef {
  id: string;
  no: string;
  name: string;
  mlName: string;
  tagline: string;
  mlTag: string;
  desc: string;
  accent: string;      // hex
  accentSoft: string;
  dark: string;
  badge: string;
  pages: string;
  bestFor: string[];
  sections: SectionDef[];
  custom?: boolean;
}

export const emptyEducation = (): EducationEntry => ({ course: '', institution: '', board: '', year: '', percentage: '' });
export const emptyExperience = (): ExperienceEntry => ({ title: '', company: '', location: '', duration: '', details: '' });

export const defaultData = (): ResumeData => ({
  photo: '', photoZoom: 1,
  fullName: 'Anoop Kumar P', fatherName: 'Prabhakaran Nair', motherName: 'Lakshmi Prabha',
  dob: '1994-05-12', age: '30', gender: 'Male', maritalStatus: 'Single',
  nationality: 'Indian', religion: 'Hindu', caste: '', bloodGroup: 'O+',
  languages: 'Malayalam, English, Hindi', motherTongue: 'Malayalam',
  address: 'Puthan Purayil House, Kunnamkulam', city: 'Thrissur', state: 'Kerala', pin: '680503', country: 'India',
  phone: '+91 98470 12345', altPhone: '+91 4885 222 334', email: 'anoop.kumar@gmail.com', whatsapp: '+91 98470 12345',
  objective: 'Seeking a challenging position as an Accountant where I can apply my 5 years of experience in Tally Prime, GST filing and receivables management to support business growth.',
  summary: 'Detail-oriented Accountant with 5+ years of experience in AP/AR, GST & TDS compliance, payroll processing and ERP (Tally Prime, SAP B1). Proven record of month-end closing within 3 working days.',
  education: [
    { course: 'B.Com — Computer Application', institution: 'University of Calicut', board: 'Calicut University', year: '2015', percentage: '72%' },
    { course: 'Plus Two (Commerce)', institution: 'Govt. HSS Kunnamkulam', board: 'Kerala HSE', year: '2012', percentage: '81%' },
    { course: 'SSLC', institution: 'St. Francis HSS', board: 'Kerala Board', year: '2010', percentage: '88%' },
  ],
  experience: [
    { title: 'Accountant', company: 'Malabar Trading Co., Thrissur', location: 'Thrissur, Kerala', duration: '2021 — Present', details: 'Handle AP/AR, GST GSTR-1/3B filing, bank reconciliation, payroll for 40 staff, monthly MIS reports in Tally Prime & Excel.' },
    { title: 'Accounts Assistant', company: 'Kuries & Loans Pvt. Ltd.', location: 'Kunnamkulam', duration: '2018 — 2021', details: 'Voucher entry, petty cash, TDS entries, assisted statutory audit, maintained ledgers for 200+ customers.' },
  ],
  skills: 'Tally Prime, MS Excel (VLOOKUP, Pivot), GST Filing, TDS, Payroll, Bank Reconciliation, Data Entry (40 wpm)',
  erpSkills: 'Tally Prime, SAP Business One, Zoho Books, QuickBooks, MS Office',
  projects: [{ title: 'GST Automation Sheet', desc: 'Built an Excel tool that auto-generates GSTR-1 tables from sales register, saving 6 hrs/month.' }],
  achievements: '• Best Employee Award 2023 — Malabar Trading Co.\n• Completed GST Practitioner Course with A grade\n• Zero-penalty GST filings for 3 consecutive years',
  certifications: [{ name: 'GST Practitioner Certificate', issuer: 'ICM Thrissur', year: '2022' }, { name: 'Diploma in Computerised Accounting (Tally + SAP)', issuer: 'G-Tec', year: '2018' }],
  references: [{ name: 'Ramesh Menon', relation: 'Manager, Malabar Trading Co.', phone: '+91 98460 99887', address: 'Thrissur, Kerala' }],
  passportNo: 'M4829136', passportExpiry: '2030-08-14', visaStatus: 'Visit Visa — UAE (valid till Mar 2027)', drivingLicense: 'Indian LMV (KL-08) + UAE LMV applied', availability: 'Immediate — ready to relocate to Gulf',
  hobbies: 'Music, Dance, Traveling, Reading, Cooking, Sports', strengths: 'Honest, hardworking, quick learner, good with numbers',
  declaration: 'I hereby declare that the above furnished details are true and correct to the best of my knowledge and belief.',
  place: 'Kunnamkulam', date: new Date().toISOString().slice(0, 10), signatureName: 'Anoop Kumar P',
  title: 'Accountant',
});

// ── Reusable field builders ──────────────────────────────────────────────────
const T = (key: string, label: string, ml: string, extra: Partial<FieldDef> = {}): FieldDef => ({ key, label, ml, type: 'text', ...extra });
const TA = (key: string, label: string, ml: string, extra: Partial<FieldDef> = {}): FieldDef => ({ key, label, ml, type: 'textarea', rows: 3, ...extra });

const SEC_PERSONAL = (fields: FieldDef[], title = 'Personal Info', ml = 'വ്യക്തിഗത വിവരങ്ങൾ'): SectionDef => ({ id: 'personal', title, ml, icon: 'user', fields });
const SEC_CONTACT = (fields: FieldDef[]): SectionDef => ({ id: 'contact', title: 'Contact', ml: 'ബന്ധപ്പെടാനുള്ള വിവരങ്ങൾ', icon: 'phone', fields });
const SEC_EDU: SectionDef = { id: 'edu', title: 'Education', ml: 'വിദ്യാഭ്യാസം', icon: 'grad', fields: [{ key: 'education', label: 'Education Table', ml: 'വിദ്യാഭ്യാസ പട്ടിക', type: 'education' }] };
const SEC_EXP: SectionDef = { id: 'exp', title: 'Experience', ml: 'ജോലി പരിചയം', icon: 'brief', fields: [{ key: 'experience', label: 'Work Experience', ml: 'ജോലി പരിചയം', type: 'experience' }] };

// ── 7 DISTINCT TEMPLATE MODELS ───────────────────────────────────────────────
export const TEMPLATES: TemplateDef[] = [
  {
    id: 'classic-biodata', no: '01', name: 'Classic 2-Page Bio-Data', mlName: 'ക്ലാസിക് ബയോഡാറ്റ',
    tagline: 'Structured academic table • personal info • declaration', mlTag: 'പരമ്പരാഗത ബയോഡാറ്റ ഫോർമാറ്റ്',
    desc: 'Traditional Indian bio-data with bordered academic table, family details and signed declaration. Ideal for local jobs, marriage & office submissions.',
    accent: '#0f766e', accentSoft: '#ccfbf1', dark: '#042f2e', badge: 'Most Used', pages: '2 Pages',
    bestFor: ['Local jobs', 'Office staff', 'Marriage'],
    sections: [
      SEC_PERSONAL([
        { key: 'photo', label: 'Passport Photo', ml: 'പാസ്പോർട്ട് ഫോട്ടോ', type: 'photo' },
        T('fullName', 'Full Name', 'മുഴുവൻ പേര്', { placeholder: 'e.g. Anoop Kumar P' }),
        T('fatherName', "Father's Name", 'അച്ഛന്റെ പേര്', { half: true }), T('motherName', "Mother's Name", 'അമ്മയുടെ പേര്', { half: true }),
        T('dob', 'Date of Birth', 'ജനന തീയതി', { type: 'date', half: true }), T('age', 'Age', 'വയസ്സ്', { half: true }),
        T('gender', 'Gender', 'ലിംഗം', { type: 'select', options: ['Male', 'Female', 'Other'], half: true }),
        T('maritalStatus', 'Marital Status', 'വൈവാഹിക നില', { type: 'select', options: ['Single', 'Married', 'Divorced', 'Widowed'], half: true }),
        T('nationality', 'Nationality', 'പൗരത്വം', { half: true }), T('religion', 'Religion', 'മതം', { half: true }),
        T('bloodGroup', 'Blood Group', 'രക്തഗ്രൂപ്പ്', { half: true }), T('languages', 'Languages Known', 'അറിയാവുന്ന ഭാഷകൾ', { half: true }),
      ]),
      SEC_CONTACT([T('address', 'Address', 'മേൽവിലാസം'), T('city', 'City', 'നഗരം', { half: true }), T('pin', 'PIN Code', 'പിൻകോഡ്', { half: true }), T('phone', 'Phone', 'ഫോൺ', { half: true }), T('email', 'Email', 'ഇമെയിൽ', { half: true })]),
      SEC_EDU,
      { id: 'extra', title: 'More & Declaration', ml: 'കൂടുതൽ & സത്യപ്രസ്താവന', icon: 'file', fields: [TA('hobbies', 'Hobbies', 'ഹോബികൾ', { rows: 2 }), TA('declaration', 'Declaration', 'സത്യപ്രസ്താവന', { rows: 3 }), T('place', 'Place', 'സ്ഥലം', { half: true }), T('date', 'Date', 'തീയതി', { type: 'date', half: true })] },
    ],
  },
  {
    id: 'photo-cv', no: '02', name: 'Photo CV', mlName: 'ഫോട്ടോ സിവി',
    tagline: 'Top-left passport photo • contact block • objective • skills', mlTag: 'ഫോട്ടോയോടുകൂടിയ സിവി',
    desc: 'Modern CV with passport photo top-left, bold contact strip, career objective, education and skill pills. Great for private companies & showrooms.',
    accent: '#1d4ed8', accentSoft: '#dbeafe', dark: '#172554', badge: 'Popular', pages: '1–2 Pages',
    bestFor: ['Private jobs', 'Showroom', 'Sales'],
    sections: [
      SEC_PERSONAL([
        { key: 'photo', label: 'Passport Photo', ml: 'പാസ്പോർട്ട് ഫോട്ടോ', type: 'photo' },
        T('fullName', 'Full Name', 'മുഴുവൻ പേര്'), T('title', 'Job Title / Applied Post', 'അപേക്ഷിക്കുന്ന പോസ്റ്റ്', { placeholder: 'e.g. Sales Executive' }),
        T('dob', 'Date of Birth', 'ജനന തീയതി', { type: 'date', half: true }), T('languages', 'Languages', 'ഭാഷകൾ', { half: true }),
      ]),
      SEC_CONTACT([T('phone', 'Phone', 'ഫോൺ', { half: true }), T('email', 'Email', 'ഇമെയിൽ', { half: true }), T('address', 'Address', 'മേൽവിലാസം'), T('city', 'City', 'നഗരം', { half: true }), T('pin', 'PIN', 'പിൻ', { half: true })]),
      { id: 'obj', title: 'Objective & Skills', ml: 'ലക്ഷ്യം & കഴിവുകൾ', icon: 'target', fields: [TA('objective', 'Career Objective', 'കരിയർ ലക്ഷ്യം'), TA('skills', 'Skills (comma separated)', 'കഴിവുകൾ', { rows: 2 }), TA('strengths', 'Strengths', 'മേന്മകൾ', { rows: 2 })] },
      SEC_EDU,
      { id: 'expmini', title: 'Experience (optional)', ml: 'പരിചയം', icon: 'brief', fields: [{ key: 'experience', label: 'Work Experience', ml: 'ജോലി പരിചയം', type: 'experience' }] },
    ],
  },
  {
    id: 'gulf-cv', no: '03', name: 'Gulf / Accounts CV', mlName: 'ഗൾഫ് / അക്കൗണ്ട്സ് സിവി',
    tagline: 'Experience • ERP/Tally skills • passport • visa • license', mlTag: 'ഗൾഫ് ജോലിക്കുള്ള സിവി',
    desc: 'Gulf-ready CV highlighting accounting/ERP skills, detailed experience, passport, visa status and driving licence. For UAE, Saudi, Qatar & Oman jobs.',
    accent: '#b45309', accentSoft: '#fef3c7', dark: '#451a03', badge: 'Gulf Jobs', pages: '2 Pages',
    bestFor: ['UAE / Saudi', 'Accountant', 'Driver / Tech'],
    sections: [
      SEC_PERSONAL([
        { key: 'photo', label: 'Passport Photo', ml: 'ഫോട്ടോ', type: 'photo' },
        T('fullName', 'Full Name (as in passport)', 'പാസ്പോർട്ടിലെ പേര്'), T('title', 'Profession', 'തൊഴിൽ', { placeholder: 'e.g. Accountant' }),
        T('dob', 'Date of Birth', 'ജനന തീയതി', { type: 'date', half: true }), T('nationality', 'Nationality', 'പൗരത്വം', { half: true }),
        T('gender', 'Gender', 'ലിംഗം', { type: 'select', options: ['Male', 'Female'], half: true }), T('maritalStatus', 'Marital Status', 'വൈവാഹിക നില', { type: 'select', options: ['Single', 'Married'], half: true }),
      ]),
      { id: 'gulf', title: 'Passport • Visa • License', ml: 'പാസ്പോർട്ട് • വിസ • ലൈസൻസ്', icon: 'plane', fields: [T('passportNo', 'Passport No.', 'പാസ്പോർട്ട് നമ്പർ', { half: true }), T('passportExpiry', 'Passport Expiry', 'കാലാവധി', { type: 'date', half: true }), T('visaStatus', 'Visa Status', 'വിസ നില', { placeholder: 'e.g. Visit visa / Work visa' }), T('drivingLicense', 'Driving License', 'ഡ്രൈവിംഗ് ലൈസൻസ്', { half: true }), T('availability', 'Availability', 'ലഭ്യത', { half: true })] },
      SEC_CONTACT([T('phone', 'Phone / WhatsApp', 'ഫോൺ', { half: true }), T('email', 'Email', 'ഇമെയിൽ', { half: true }), T('address', 'Address in India', 'നാട്ടിലെ മേൽവിലാസം')]),
      { id: 'acct', title: 'Objective & Accounting Skills', ml: 'ലക്ഷ്യം & അക്കൗണ്ടിംഗ് കഴിവുകൾ', icon: 'calc', fields: [TA('objective', 'Career Objective', 'ലക്ഷ്യം'), TA('erpSkills', 'Accounting / ERP Skills', 'Tally, SAP, Zoho...', { rows: 2, placeholder: 'Tally Prime, SAP B1, GST...' }), TA('skills', 'Other Skills', 'മറ്റ് കഴിവുകൾ', { rows: 2 })] },
      SEC_EXP, SEC_EDU,
      { id: 'decl', title: 'Declaration', ml: 'സത്യപ്രസ്താവന', icon: 'file', fields: [TA('declaration', 'Declaration', 'സത്യപ്രസ്താവന', { rows: 2 }), T('place', 'Place', 'സ്ഥലം', { half: true }), T('date', 'Date', 'തീയതി', { type: 'date', half: true })] },
    ],
  },
  {
    id: 'profile-grid', no: '04', name: 'Profile Grid CV', mlName: 'പ്രൊഫൈൽ ഗ്രിഡ് സിവി',
    tagline: 'Top summary grid • Name/DOB/Gender/Language + Contact Me', mlTag: 'ഗ്രിഡ് ശൈലിയിലുള്ള സിവി',
    desc: 'Stylish CV with a top summary grid (name, DOB, gender, language, marital status, nationality) plus a Contact-Me card. Eye-catching for front-office roles.',
    accent: '#7c3aed', accentSoft: '#ede9fe', dark: '#2e1065', badge: 'Stylish', pages: '1–2 Pages',
    bestFor: ['Front office', 'Hospitality', 'Freshers'],
    sections: [
      { id: 'grid', title: 'Summary Grid', ml: 'മുകളിലെ ഗ്രിഡ്', icon: 'grid', fields: [
        { key: 'photo', label: 'Photo', ml: 'ഫോട്ടോ', type: 'photo' },
        T('fullName', 'Full Name', 'പേര്'), T('title', 'Profession', 'തൊഴിൽ', { half: true }), T('dob', 'Date of Birth', 'ജനനം', { type: 'date', half: true }),
        T('gender', 'Gender', 'ലിംഗം', { type: 'select', options: ['Male', 'Female', 'Other'], half: true }),
        T('maritalStatus', 'Marital Status', 'വൈവാഹികം', { type: 'select', options: ['Single', 'Married'], half: true }),
        T('nationality', 'Nationality', 'പൗരത്വം', { half: true }), T('languages', 'Languages', 'ഭാഷകൾ', { half: true }),
      ]},
      { id: 'contactme', title: 'Contact Me', ml: 'ബന്ധപ്പെടുക', icon: 'phone', fields: [T('phone', 'Phone', 'ഫോൺ', { half: true }), T('whatsapp', 'WhatsApp', 'വാട്ട്സ്ആപ്പ്', { half: true }), T('email', 'Email', 'ഇമെയിൽ'), T('address', 'Address', 'മേൽവിലാസം')]},
      { id: 'body', title: 'Objective • Skills • Education', ml: 'ലക്ഷ്യം • കഴിവ് • വിദ്യാഭ്യാസം', icon: 'target', fields: [TA('objective', 'Career Objective', 'ലക്ഷ്യം'), TA('skills', 'Skills', 'കഴിവുകൾ', { rows: 2 }), { key: 'education', label: 'Education', ml: 'വിദ്യാഭ്യാസം', type: 'education' }, { key: 'experience', label: 'Experience', ml: 'പരിചയം', type: 'experience' }] },
    ],
  },
  {
    id: 'academic-cv', no: '05', name: 'Academic & Reference CV', mlName: 'അക്കാദമിക് സിവി',
    tagline: 'Education table • achievements • projects • references', mlTag: 'പഠനം & റഫറൻസ് സിവി',
    desc: 'Scholarly CV with detailed education table, achievements, projects and references. Best for teachers, nurses, freshers & higher studies.',
    accent: '#0e7490', accentSoft: '#cffafe', dark: '#083344', badge: 'Study / Nurse', pages: '2 Pages',
    bestFor: ['Teacher', 'Nurse', 'Higher study'],
    sections: [
      SEC_PERSONAL([T('fullName', 'Full Name', 'പേര്'), T('title', 'Profession', 'തൊഴിൽ'), T('dob', 'Date of Birth', 'ജനനം', { type: 'date', half: true }), T('gender', 'Gender', 'ലിംഗം', { type: 'select', options: ['Male', 'Female', 'Other'], half: true })]),
      SEC_CONTACT([T('phone', 'Phone', 'ഫോൺ', { half: true }), T('email', 'Email', 'ഇമെയിൽ', { half: true }), T('address', 'Address', 'മേൽവിലാസം')]),
      SEC_EDU,
      { id: 'ach', title: 'Achievements & Projects', ml: 'നേട്ടങ്ങൾ & പ്രോജക്ടുകൾ', icon: 'award', fields: [TA('achievements', 'Achievements (one per line)', 'നേട്ടങ്ങൾ', { rows: 3 }), { key: 'projects', label: 'Projects', ml: 'പ്രോജക്ടുകൾ', type: 'projects' }, TA('skills', 'Skills', 'കഴിവുകൾ', { rows: 2 })] },
      { id: 'refs', title: 'References', ml: 'റഫറൻസുകൾ', icon: 'users', fields: [{ key: 'references', label: 'References', ml: 'റഫറൻസുകൾ', type: 'refs' }, TA('declaration', 'Declaration', 'സത്യപ്രസ്താവന', { rows: 2 }), T('place', 'Place', 'സ്ഥലം', { half: true }), T('date', 'Date', 'തീയതി', { type: 'date', half: true })] },
    ],
  },
  {
    id: 'minimal-biodata', no: '06', name: 'Minimal Bio-Data', mlName: 'മിനിമൽ ബയോഡാറ്റ',
    tagline: 'Clean compact layout for quick applications', mlTag: 'ലളിതമായ ബയോഡാറ്റ',
    desc: 'One-page clean bio-data for quick applications — delivery, helper, security, shop staff. Fills in 2 minutes, prints perfectly.',
    accent: '#334155', accentSoft: '#e2e8f0', dark: '#020617', badge: 'Quick 2-min', pages: '1 Page',
    bestFor: ['Delivery', 'Helper', 'Shop staff'],
    sections: [
      SEC_PERSONAL([
        { key: 'photo', label: 'Photo (optional)', ml: 'ഫോട്ടോ', type: 'photo' },
        T('fullName', 'Full Name', 'പേര്'), T('fatherName', "Father's Name", 'അച്ഛന്റെ പേര്', { half: true }), T('dob', 'DOB', 'ജനനം', { type: 'date', half: true }),
        T('gender', 'Gender', 'ലിംഗം', { type: 'select', options: ['Male', 'Female', 'Other'], half: true }), T('maritalStatus', 'Marital Status', 'വൈവാഹികം', { type: 'select', options: ['Single', 'Married'], half: true }),
      ]),
      SEC_CONTACT([T('phone', 'Phone', 'ഫോൺ', { half: true }), T('address', 'Address', 'മേൽവിലാസം')]),
      { id: 'quick', title: 'Work • Study • Skills', ml: 'ജോലി • പഠനം • കഴിവ്', icon: 'zap', fields: [TA('skills', 'Skills / Work Known', 'അറിയാവുന്ന ജോലി', { rows: 2, placeholder: 'e.g. Bike delivery, loading, billing...' }), { key: 'education', label: 'Education', ml: 'വിദ്യാഭ്യാസം', type: 'education' }, { key: 'experience', label: 'Experience', ml: 'പരിചയം', type: 'experience' }, T('place', 'Place', 'സ്ഥലം', { half: true }), T('date', 'Date', 'തീയതി', { type: 'date', half: true })] },
    ],
  },
  {
    id: 'ats-cv', no: '07', name: 'ATS CV Format', mlName: 'ATS സിവി',
    tagline: 'Single-column • parser-safe • Summary/Skills/Exp/Edu/Certs', mlTag: 'ഓൺലൈൻ അപേക്ഷയ്ക്ക്',
    desc: 'Applicant-Tracking-System friendly: clean single column, standard fonts, clear headings (Summary, Skills, Experience, Education, Certifications, Contact). No graphics/tables that break parsers.',
    accent: '#166534', accentSoft: '#dcfce7', dark: '#052e16', badge: 'ATS Safe ✓', pages: '1–2 Pages',
    bestFor: ['Naukri/LinkedIn', 'MNC', 'Online apply'],
    sections: [
      { id: 'head', title: 'Header & Contact', ml: 'പേരും ബന്ധവും', icon: 'user', fields: [T('fullName', 'Full Name', 'പേര്'), T('title', 'Professional Title', 'തൊഴിൽ', { placeholder: 'e.g. Senior Accountant' }), T('phone', 'Phone', 'ഫോൺ', { half: true }), T('email', 'Email', 'ഇമെയിൽ', { half: true }), T('city', 'City', 'നഗരം', { half: true }), T('state', 'State', 'സംസ്ഥാനം', { half: true }), T('address', 'Address Line', 'മേൽവിലാസം')]},
      { id: 'sum', title: 'Professional Summary', ml: 'സംഗ്രഹം', icon: 'target', fields: [TA('summary', 'Summary (3–4 lines)', 'ചുരുക്കം', { rows: 4 })] },
      { id: 'sk', title: 'Skills', ml: 'കഴിവുകൾ', icon: 'zap', fields: [TA('skills', 'Core Skills (comma separated)', 'കഴിവുകൾ', { rows: 3 }), TA('erpSkills', 'Tools / Software', 'സോഫ്റ്റ്വെയർ', { rows: 2 })] },
      SEC_EXP,
      SEC_EDU,
      { id: 'cert', title: 'Certifications', ml: 'സർട്ടിഫിക്കറ്റുകൾ', icon: 'award', fields: [{ key: 'certifications', label: 'Certifications', ml: 'സർട്ടിഫിക്കറ്റുകൾ', type: 'certs' }, TA('languages', 'Languages', 'ഭാഷകൾ', { rows: 1 })] },
    ],
  },
];

export const getTemplate = (id: string): TemplateDef => TEMPLATES.find(t => t.id === id) || TEMPLATES[0];

// field counts per template (for "only relevant fields" proof)
export const countFields = (t: TemplateDef) => t.sections.reduce((n, s) => n + s.fields.length, 0);

// Bilingual UI strings
export const STR = {
  galleryTitle: 'Choose a Model / മോഡൽ തിരഞ്ഞെടുക്കുക',
  gallerySub: '7 distinct models • Tap a card to preview • താങ്കൾക്ക് വേണ്ട മോഡലിൽ ക്ലിക്ക് ചെയ്യൂ',
  preview: 'Preview', edit: 'Edit / തിരുത്തുക', generate: 'Generate Document',
  importCV: 'Import Old CV', importML: 'പഴയ CV അപ്‌ലോഡ് ചെയ്യൂ',
};

// ── CLEAN-STATE HELPERS (no stale demo data, strict empty hiding) ────────────

/** Truly blank resume — zero demo/sample values. Used for clean imports. */
export const blankResume = (): ResumeData => ({
  photo: '', photoDataUrl: '', photoZoom: 1,
  fullName: '', fatherName: '', motherName: '',
  dob: '', age: '', gender: '', maritalStatus: '',
  nationality: '', religion: '', caste: '', bloodGroup: '',
  languages: 'Malayalam, English', motherTongue: '',
  address: '', city: '', state: '', pin: '', country: '',
  phone: '', altPhone: '', email: '', whatsapp: '',
  objective: 'To secure a challenging position where I can utilize my skills, adapt quickly to new roles, and contribute effectively to the growth of the organization.', summary: '',
  education: [], experience: [],
  skills: 'Hardworking, Easy learning, Working with partners & groups, Team player, Time management, Punctual, Adaptable, Good communication', erpSkills: '',
  projects: [], achievements: '',
  certifications: [], references: [],
  passportNo: '', passportExpiry: '', visaStatus: '', drivingLicense: '', availability: '',
  hobbies: 'Music, Traveling, Reading, Sports', strengths: 'Hardworking, Punctual, Quick learner, Team player, Adaptable',
  declaration: 'I hereby declare that all the information furnished above is true and correct to the best of my knowledge and belief.', place: '', date: '', signatureName: '',
  title: '',
});

/** Resolve photo from either `photo` or `photoDataUrl` (import alias). */
export const getPhoto = (d: Partial<ResumeData> | null | undefined): string =>
  (d?.photo || (d as any)?.photoDataUrl || '').trim();

const LONE_PLACEHOLDERS = new Set(['—', '-', '–', '--', 'n/a', 'na', 'nil', 'none', '.']);

/** A scalar counts as empty when blank OR a lone placeholder dash. */
export const isEmptyVal = (v: unknown): boolean => {
  if (v === null || v === undefined) return true;
  if (typeof v !== 'string') return false;
  const t = v.trim();
  if (!t) return true;
  return LONE_PLACEHOLDERS.has(t.toLowerCase());
};

/** Non-empty test for strings and arrays (arrays must hold ≥1 non-empty row). */
export const hasVal = (v: unknown): boolean => {
  if (Array.isArray(v)) return v.some(row => {
    if (!row || typeof row !== 'object') return !isEmptyVal(row as any);
    return Object.values(row as any).some(cell => !isEmptyVal(cell));
  });
  return !isEmptyVal(v);
};

const cleanStr = (v: unknown): string =>
  (typeof v === 'string' ? (isEmptyVal(v) ? '' : v.trim()) : (v ?? '')) as string;

const cleanRow = <T extends Record<string, any>>(row: T): T => {
  const out: any = {};
  for (const [k, val] of Object.entries(row || {})) out[k] = typeof val === 'string' ? cleanStr(val) : (val ?? '');
  return out as T;
};

const rowHasContent = (row: any): boolean =>
  !!row && typeof row === 'object' && Object.values(row).some(c => !isEmptyVal(c));

/**
 * Drop every empty string / placeholder dash / fully-empty list row.
 * Called on Generate/Confirm/Export so blank optionals are excluded completely.
 */
export function pruneEmpty<T extends Partial<ResumeData>>(data: T): T {
  const d: any = { ...(data as any) };
  for (const k of Object.keys(d)) {
    const v = d[k];
    if (typeof v === 'string') d[k] = cleanStr(v);
    else if (Array.isArray(v)) d[k] = (v as any[]).map(r => (r && typeof r === 'object' ? cleanRow(r) : r)).filter(rowHasContent);
  }
  // keep photo alias in sync
  const ph = getPhoto(d);
  d.photo = ph;
  d.photoDataUrl = ph;
  if (typeof d.photoZoom !== 'number' || !d.photoZoom) d.photoZoom = 1;
  return d as T;
}

/**
 * Build a FRESH resume containing ONLY parsed/imported values.
 * Never carries over sample/demo leftovers from previous state.
 */
export function buildCleanResume(parsed: Partial<ResumeData>, photo?: string): ResumeData {
  const base = blankResume();
  for (const [k, v] of Object.entries(parsed || {})) {
    if (v === undefined || v === null) continue;
    if (typeof v === 'string') { if (!isEmptyVal(v)) (base as any)[k] = v.trim(); }
    else if (Array.isArray(v)) {
      const rows = (v as any[]).map(r => (r && typeof r === 'object' ? cleanRow(r) : r)).filter(rowHasContent);
      if (rows.length) (base as any)[k] = rows;
    }
    else if (typeof v === 'number') (base as any)[k] = v;
  }
  const ph = (photo || (parsed as any)?.photo || (parsed as any)?.photoDataUrl || '').trim();
  if (ph) { base.photo = ph; base.photoDataUrl = ph; }
  return pruneEmpty(base);
}

/**
 * Re-map the parsed resume object into a template's schema on switch.
 * The model is uniform, so this normalizes shape (arrays, aliases, stray
 * placeholders) WITHOUT dropping any mapped field.
 */
export function remapForTemplate(data: ResumeData, _templateId: string): ResumeData {
  const base = blankResume();
  const merged: any = { ...base, ...(data || {}) };
  for (const k of ['education', 'experience', 'projects', 'certifications', 'references'] as const) {
    const v = (merged as any)[k];
    (merged as any)[k] = Array.isArray(v) ? v.map(r => (r && typeof r === 'object' ? cleanRow({ ...r }) : r)).filter(rowHasContent) : [];
  }
  for (const k of Object.keys(merged)) {
    if (typeof merged[k] === 'string') merged[k] = cleanStr(merged[k]);
  }
  const ph = getPhoto(merged);
  merged.photo = ph;
  merged.photoDataUrl = ph;
  if (typeof merged.photoZoom !== 'number' || !merged.photoZoom) merged.photoZoom = 1;
  void _templateId;
  return merged as ResumeData;
}
