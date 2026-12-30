// ─── CV text extraction + heuristic re-mapping + OCR ─────────────────────────
import type { ResumeData } from '../core';
import { blankResume } from '../core';

export type Conf = 'high' | 'med' | 'low' | 'missing';
export interface ParseResult {
  data: Partial<ResumeData>;
  confidence: Record<string, Conf>;
  rawText: string;
  found: string[];
  missing: string[];
  suggestions: string[];
  /** Embedded photo extracted from the file (data URL), if any. */
  photo?: string;
}

export interface FilePayload { text: string; photo: string; }

// ---------- file → text + embedded photo ----------
export async function extractTextFromFile(file: File, onProgress?: (p: string) => void): Promise<string> {
  return (await extractFilePayload(file, onProgress)).text;
}

/** Extract both raw text AND an embedded photo (PDF/DOCX) from one upload. */
export async function extractFilePayload(file: File, onProgress?: (p: string) => void): Promise<FilePayload> {
  const ext = file.name.toLowerCase().split('.').pop() || '';
  const type = file.type.toLowerCase();
  if (type.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'bmp'].includes(ext)) {
    onProgress?.('Running OCR on image… (വായിക്കുന്നു)');
    return { text: await ocrImage(file, onProgress), photo: '' };
  }
  if (type.includes('pdf') || ext === 'pdf') {
    onProgress?.('Reading PDF…');
    const [text, photo] = await Promise.all([
      extractPdfText(file).catch(() => ''),
      extractPdfPhoto(file).catch(() => ''),
    ]);
    return { text, photo };
  }
  if (ext === 'docx' || type.includes('word') || type.includes('officedocument')) {
    onProgress?.('Reading Word file…');
    const [text, photo] = await Promise.all([
      extractDocxText(file).catch(() => ''),
      extractDocxPhoto(file).catch(() => ''),
    ]);
    return { text, photo };
  }
  onProgress?.('Reading text…');
  return { text: await file.text().catch(() => ''), photo: '' };
}

async function pdfjsLib(): Promise<any> {
  const pdfjs: any = await import('pdfjs-dist');
  try {
    pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
  } catch { /* ignore */ }
  return pdfjs;
}

async function extractPdfText(file: File): Promise<string> {
  const pdfjs = await pdfjsLib();
  const buf = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: buf }).promise;
  let out = '';
  const n = Math.min(pdf.numPages, 12);
  for (let i = 1; i <= n; i++) {
    const page = await pdf.getPage(i);
    const tc = await page.getTextContent();
    out += tc.items.map((it: any) => it.str || '').join(' ') + '\n';
  }
  try { await pdf.destroy(); } catch {}
  return out;
}

/** Best-effort embedded-photo extraction from a PDF (portrait-ish XObject image). */
async function extractPdfPhoto(file: File): Promise<string> {
  try {
    const pdfjs = await pdfjsLib();
    const buf = await file.arrayBuffer();
    const pdf = await pdfjs.getDocument({ data: buf }).promise;
    const OPS = pdfjs.OPS || {};
    const pages = Math.min(pdf.numPages, 2);
    let best: { url: string; area: number } | null = null;

    const getObj = (page: any, name: string): Promise<any> =>
      new Promise((resolve) => {
        let settled = false;
        const done = (v: any) => { if (!settled) { settled = true; resolve(v); } };
        try {
          const maybe = page.objs?.get(name, (img: any) => done(img));
          if (maybe && typeof maybe.then === 'function') maybe.then(done).catch(() => done(null));
          else if (maybe && (maybe as any).width) done(maybe);
        } catch { done(null); }
        setTimeout(() => done(null), 1200);
      });

    const imgToUrl = (img: any): string => {
      if (!img || !img.width || !img.height || !img.data) return '';
      const w = img.width, h = img.height;
      if (w < 60 || h < 60 || w > 2000 || h > 2000) return '';
      const raw = img.data as Uint8ClampedArray | Uint8Array | number[];
      if (raw.length !== w * h * 4 && raw.length !== w * h * 3) return '';
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      if (!ctx) return '';
      try {
        const rgba = new Uint8ClampedArray(w * h * 4);
        if (raw.length === w * h * 4) rgba.set(raw as any);
        else { for (let p = 0; p < w * h; p++) { rgba[p * 4] = (raw as any)[p * 3]; rgba[p * 4 + 1] = (raw as any)[p * 3 + 1]; rgba[p * 4 + 2] = (raw as any)[p * 3 + 2]; rgba[p * 4 + 3] = 255; } }
        ctx.putImageData(new ImageData(rgba, w, h), 0, 0);
        return c.toDataURL('image/jpeg', 0.85);
      } catch { return ''; }
    };

    for (let p = 1; p <= pages; p++) {
      const page = await pdf.getPage(p);
      let opList: any;
      try { opList = await page.getOperatorList(); } catch { continue; }
      const viewport = page.getViewport({ scale: 1 });
      const names: string[] = [];
      for (let i = 0; i < opList.fnArray.length; i++) {
        if (opList.fnArray[i] === OPS.paintImageXObject) {
          const a = opList.argsArray[i];
          if (a && typeof a[0] === 'string' && !names.includes(a[0])) names.push(a[0]);
        }
      }
      for (const name of names.slice(0, 8)) {
        const img = await getObj(page, name);
        if (!img?.width || !img?.height) continue;
        // skip full-page backgrounds / tiny icons; prefer portrait-ish photos
        const ratio = img.width / img.height;
        if (img.width > viewport.width * 0.95 && img.height > viewport.height * 0.5) continue;
        if (ratio < 0.35 || ratio > 2.2) continue;
        const area = img.width * img.height;
        if (best && area <= best.area) continue;
        const url = imgToUrl(img);
        if (url) best = { url, area };
      }
      if (best) break;
    }
    try { await pdf.destroy(); } catch {}
    return best?.url || '';
  } catch { return ''; }
}

async function mammothLib(): Promise<any> {
  let mammoth: any;
  try {
    // @ts-ignore - browser bundle has no types
    mammoth = await import('mammoth/mammoth.browser.js');
    if (mammoth && !mammoth.extractRawText && mammoth.default) mammoth = mammoth.default;
  } catch {
    mammoth = await import('mammoth');
  }
  return mammoth;
}

async function extractDocxText(file: File): Promise<string> {
  const mammoth = await mammothLib();
  const buf = await file.arrayBuffer();
  const res = await mammoth.extractRawText({ arrayBuffer: buf });
  return res.value || '';
}

/** First embedded image of a DOCX → data URL (passport photo on CVs). */
async function extractDocxPhoto(file: File): Promise<string> {
  try {
    const mammoth = await mammothLib();
    if (!mammoth?.images?.inline) return '';
    const buf = await file.arrayBuffer();
    let first = '';
    await mammoth.convertToHtml(
      { arrayBuffer: buf },
      {
        convertImage: mammoth.images.inline((el: any) =>
          el.readAsBase64String().then((s: string) => {
            if (!first && s && s.length > 4000) first = `data:${el.contentType || 'image/jpeg'};base64,${s}`;
            return {};
          }).catch(() => ({}))
        ),
      }
    );
    return first;
  } catch { return ''; }
}

export async function ocrImage(file: File | Blob, onProgress?: (p: string) => void): Promise<string> {
  const Tesseract: any = await import('tesseract.js');
  const worker: any = await Tesseract.createWorker('eng');
  try {
    onProgress?.('OCR: scanning document…');
    const url = URL.createObjectURL(file);
    const { data } = await worker.recognize(url);
    URL.revokeObjectURL(url);
    return data?.text || '';
  } finally {
    try { await worker.terminate(); } catch {}
  }
}

// ---------- heuristic re-mapping ----------
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE_RE = /(\+?\d[\d\s\-()]{7,}\d)/g;
const DOB_RE = /(?:dob|birth|born)[^\d]{0,12}(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}|\d{4}[\/\-.]\d{1,2}[\/\-.]\d{1,2})/i;
const DOB_LOOSE = /(\d{1,2}[\/\-.]\d{1,2}[\/\-.](?:19|20)\d{2})/;
const PIN_RE = /\b(\d{6})\b/;
const PASS_RE = /passport\s*(?:no\.?|number)?\s*[:\-]?\s*([A-Z0-9]{6,12})/i;
const VISA_KEYS = ['visit visa', 'work visa', 'employment visa', 'tourist visa', 'residence visa', 'green card'];
const SKILL_WORDS = ['tally', 'sap', 'excel', 'gst', 'tds', 'payroll', 'accounting', 'photoshop', 'autocad', 'driving', 'welding', 'electrician', 'plumbing', 'nursing', 'teaching', 'sales', 'marketing', 'data entry', 'computer', 'ms office', 'word', 'powerpoint', 'quickbooks', 'zoho', 'prime', 'reconciliation', 'audit', 'billing', 'cashier', 'store', 'helper', 'delivery', 'security', 'cooking', 'tailoring', 'fitter', 'mason', 'carpenter', 'mechanic', 'hvac', 'ndt', 'qa', 'qc', 'safety', 'scaffolding', 'forklift', 'crane', 'operator'];
const EDU_WORDS = ['sslc', 'cbse', 'icse', 'plus two', '+2', 'hse', 'hsc', 'diploma', 'iti', 'b.com', 'bcom', 'b.a', 'b.sc', 'bsc', 'b.tech', 'm.com', 'mba', 'mca', 'bca', 'nursing', 'gnm', 'anm', 'degree', 'masters', 'phd', '10th', '12th'];

/** Stop boundary: never parse Languages/Skills past these tail sections. */
const STOP_LINE_RE = /^\s*(declaration|references?\b|referees?\b|abilities\b|acknowledgement|place\s*:|date\s*:|signature)/i;

function truncateAtStop(text: string): string {
  const lines = (text || '').split('\n');
  let idx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (STOP_LINE_RE.test(lines[i].trim())) { idx = i; break; }
  }
  if (idx <= 0) return text;
  return lines.slice(0, idx).join('\n');
}

function cleanPhone(p: string) { return p.replace(/[^\d+]/g, '').replace(/^00/, '+'); }

/** Gender ONLY from explicit labels — never guessed from unrelated text. */
function parseGender(text: string): string {
  const m = text.match(/(?:gender|sex)\s*[:\-–]\s*(female|male|other|transgender|trans)/i);
  if (!m) return '';
  const g = m[1].toLowerCase();
  if (g.startsWith('female')) return 'Female';
  if (g.startsWith('male')) return 'Male';
  return 'Other';
}

/** Marital status ONLY from explicit labels (checks unmarried before married). */
function parseMarital(text: string): string {
  const m = text.match(/(?:marital\s*status|marital|status)\s*[:\-–]\s*(unmarried|single|married|divorced|widowed|widow)/i);
  if (!m) return '';
  const s = m[1].toLowerCase();
  if (s === 'unmarried' || s === 'single') return 'Single';
  if (s === 'married') return 'Married';
  if (s === 'divorced') return 'Divorced';
  return 'Widowed';
}

function guessName(lines: string[], text: string): string {
  for (const ln of lines.slice(0, 6)) {
    const t = ln.trim().replace(/^(mr|mrs|ms|name|cv|resume|bio[\s-]?data|curriculum vitae)\s*[:\-]?\s*/i, '');
    if (/resume|cv|bio|curriculum|objective|contact/i.test(t)) continue;
    const words = t.split(/\s+/).filter(Boolean);
    if (words.length >= 2 && words.length <= 5 && /^[A-Za-z.\s()]+$/.test(t) && t.length >= 5 && t.length <= 45) return t.replace(/\s+/g, ' ').trim();
  }
  const m = text
    .split(/\r?\n/)
    .map(l => l.trim())
    .find(l =>
      /^(?:full\s*)?name\s*[:\-]/i.test(l) &&
      !/(strength|hobbi|declar|object|educat|father|mother|address|email|phone)/i.test(l)
    )?.match(/[:\-]\s*([A-Za-z.\s]{4,45})/i) || null;
  return m ? m[1].trim() : '';
}

function splitSections(text: string): Record<string, string> {
  const heads: Record<string, RegExp> = {
    objective: /(objective|career objective|profile|professional summary|summary|about me)/i,
    education: /(education|academic|qualification|educational background)/i,
    experience: /(experience|employment|work history|professional experience|career history)/i,
    skills: /(skills|technical skills|core competencies|competencies|key skills)/i,
    projects: /(projects?|academic projects?)/i,
    achievements: /(achievements?|accomplishments?|awards?)/i,
    certifications: /(certifications?|certificates?|licenses?|training)/i,
    references: /(references?|referees?)/i,
    personal: /(personal (details|information|profile)|declaration)/i,
  };
  const lines = text.split(/\n+/);
  const secs: Record<string, string> = {};
  let cur = 'top'; const buf: Record<string, string[]> = { top: [] };
  for (const ln of lines) {
    const s = ln.trim();
    if (s.length < 40) {
      let hit: string | null = null;
      for (const [k, re] of Object.entries(heads)) if (re.test(s)) { hit = k; break; }
      if (hit) { cur = hit; buf[cur] = buf[cur] || []; continue; }
    }
    (buf[cur] = buf[cur] || []).push(s);
  }
  for (const k of Object.keys(buf)) secs[k] = buf[k].join('\n').trim();
  return secs;
}

export function remapTextToResume(raw: string): ParseResult {
  const text = (raw || '').replace(/\r/g, '\n').replace(/[ \t]+/g, ' ');
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const secs = splitSections(text);
  // Keyword scans must stop at DECLARATION / REFERENCES / ABILITIES / Place-Date tail
  const scanText = truncateAtStop(text);
  const scanSkills = truncateAtStop(secs.skills || '');
  const data: Partial<ResumeData> = {};
  const confidence: Record<string, Conf> = {};
  const found: string[] = []; const missing: string[] = []; const suggestions: string[] = [];
  const set = (k: string, v: any, c: Conf, label: string) => {
    if (v && (typeof v !== 'string' || v.trim()) && (!Array.isArray(v) || v.length)) { (data as any)[k] = v; confidence[k] = c; found.push(label); }
    else { confidence[k] = 'missing'; missing.push(label); }
  };

  const name = guessName(lines, text);
  set('fullName', name, name ? 'high' : 'missing', 'Name');

  const emails = [...new Set((text.match(EMAIL_RE) || []).map(e => e.toLowerCase()))];
  set('email', emails[0] || '', emails.length ? 'high' : 'missing', 'Email');

  const phones = [...new Set((text.match(PHONE_RE) || []).map(cleanPhone).filter(p => p.replace(/\D/g, '').length >= 10 && p.replace(/\D/g, '').length <= 15))];
  set('phone', phones[0] || '', phones.length ? 'high' : 'missing', 'Phone');
  if (phones[1]) data.altPhone = phones[1];

  let dob = '';
  const dm = text.match(DOB_RE) || text.match(DOB_LOOSE);
  if (dm) dob = dm[1];
  set('dob', dob, dob ? 'med' : 'missing', 'Date of Birth');

  const pin = (text.match(PIN_RE) || [])[1] || '';
  const addrLines = lines.filter(l => /house|p\.?o|post|street|road|nagar|lane|village|district|kerala|karnataka|tamil|india|pin/i.test(l)).slice(0, 2).join(', ');
  set('address', addrLines, addrLines ? 'med' : 'missing', 'Address');
  if (typeof data.address === 'string') { const cleanAddr = data.address.split(/(?:OBJECTIVE|EDUCATION|FATHER'?S\s+NAME|HOBBIES|DECLARATION|SKILLS)/i)[0].replace(/\s+/g, ' ').trim().slice(0, 180); if (cleanAddr) data.address = cleanAddr; }
  if (pin) data.pin = pin;
  const cityM = text.match(/(thrissur|kochi|ernakulam|kollam|trivandrum|thiruvananthapuram|kozhikode|calicut|kannur|palakkad|malappuram|kottayam|alappuzha|pathanamthitta|idukki|wayanad|kasaragod|bangalore|bengaluru|chennai|mumbai|delhi|dubai|sharjah|doha|riyadh|jeddah|muscat|kuwait|bahrain)/i);
  if (cityM) data.city = cityM[1];

  // gender / marital — explicit labels only, never guessed
  const g = parseGender(text);
  if (g) { data.gender = g; confidence.gender = 'high'; found.push('Gender'); } else { confidence.gender = 'missing'; missing.push('Gender'); }
  const mar = parseMarital(text);
  if (mar) { data.maritalStatus = mar; confidence.maritalStatus = 'high'; found.push('Marital Status'); } else { confidence.maritalStatus = 'missing'; }
  const nat = /indian/i.test(scanText) ? 'Indian' : '';
  if (nat) data.nationality = nat;

  const rawObj = (secs.objective || secs.top || '')
    .split(/(?:EDUCATION|PERSONAL\s+PROFILE|FATHER'?S\s+NAME|HOBBIES|DECLARATION|SKILLS|\b\d{10}\b)/i)[0] || '';
  const obj = rawObj.replace(/\s+/g, ' ').trim().slice(0, 260);
  set('objective', obj && obj.length > 30 ? obj : '', obj && obj.length > 30 ? 'med' : 'missing', 'Career Objective');
  if (data.objective) data.summary = data.objective as string;

  // skills — stop at declaration/references/abilities tail
  const skillSrc = (scanSkills || scanText).toLowerCase();
  const hits = SKILL_WORDS.filter(w => skillSrc.includes(w));
  const skillLine = scanSkills ? scanSkills.split('\n').slice(0, 8).join(', ').slice(0, 500) : hits.map(h => h.toUpperCase()).join(', ');
  set('skills', skillLine, hits.length >= 3 ? 'high' : hits.length ? 'med' : 'missing', 'Skills');
  const erp = ['tally', 'sap', 'zoho', 'quickbooks', 'excel', 'gst'].filter(w => skillSrc.includes(w));
  if (erp.length) data.erpSkills = erp.map(w => w.toUpperCase()).join(', ');

  // languages — stop at declaration/references/abilities tail
  const langSrc = scanText.toLowerCase();
  const langs = ['malayalam', 'english', 'hindi', 'tamil', 'kannada', 'arabic', 'urdu'].filter(l => langSrc.includes(l));
  if (langs.length) { data.languages = langs.map(l => l[0].toUpperCase() + l.slice(1)).join(', '); confidence.languages = 'med'; found.push('Languages'); }

  const eduSrc = secs.education || '';
  const eduLines = eduSrc.split('\n').filter(l => l.length > 3).slice(0, 6);
  const edu: ResumeData['education'] = [];
  for (const ln of eduLines) {
    const yr = (ln.match(/(19|20)\d{2}/) || [])[0] || '';
    const pct = (ln.match(/\d{2,3}\s?%/) || [])[0] || '';
    const hasEdu = EDU_WORDS.some(w => ln.toLowerCase().includes(w));
    if (hasEdu || yr) edu.push({ course: ln.slice(0, 80), institution: '', board: '', year: yr, percentage: pct });
  }
  if (!edu.length) {
    for (const ln of lines) {
      if (EDU_WORDS.some(w => ln.toLowerCase().includes(w)) && ln.length < 120) {
        const yr = (ln.match(/(19|20)\d{2}/) || [])[0] || '';
        edu.push({ course: ln.slice(0, 80), institution: '', board: '', year: yr, percentage: '' });
        if (edu.length >= 4) break;
      }
    }
  }
  set('education', edu, edu.length ? 'med' : 'missing', 'Education');

  const expSrc = secs.experience || '';
  const expLines = expSrc.split('\n').filter(l => l.length > 4);
  const exp: ResumeData['experience'] = [];
  const chunks: string[][] = []; let cur: string[] = [];
  for (const ln of expLines) {
    if (/(19|20)\d{2}|present|years?|months?/i.test(ln) && cur.length) { chunks.push(cur); cur = [ln]; }
    else cur.push(ln);
    if (cur.join(' ').length > 400) { chunks.push(cur); cur = []; }
  }
  if (cur.length) chunks.push(cur);
  for (const c of chunks.slice(0, 5)) {
    const joined = c.join(' ');
    const dur = (joined.match(/((?:19|20)\d{2}\s*[–—-]\s*(?:present|(?:19|20)\d{2})|\d+\s*(?:years?|yrs?|months?))/i) || [])[0] || '';
    exp.push({ title: c[0]?.slice(0, 70) || 'Work Experience', company: c[1]?.slice(0, 70) || '', location: '', duration: dur, details: joined.slice(0, 300) });
  }
  if (!exp.length && /fresher/i.test(text)) suggestions.push('Detected Fresher — experience left empty.');
  set('experience', exp, exp.length ? 'med' : 'missing', 'Experience');

  if (secs.achievements) { data.achievements = secs.achievements.slice(0, 600); confidence.achievements = 'med'; found.push('Achievements'); }
  if (secs.projects) {
    const pl = secs.projects.split('\n').filter(l => l.length > 4).slice(0, 4);
    data.projects = pl.map((p, i) => ({ title: p.slice(0, 60) || `Project ${i + 1}`, desc: p.slice(0, 220) }));
    if (pl.length) { confidence.projects = 'med'; found.push('Projects'); }
  }
  if (secs.certifications) {
    const cl = secs.certifications.split('\n').filter(l => l.length > 3).slice(0, 4);
    data.certifications = cl.map(c => ({ name: c.slice(0, 80), issuer: '', year: (c.match(/(19|20)\d{2}/) || [])[0] || '' }));
    if (cl.length) { confidence.certifications = 'med'; found.push('Certifications'); }
  }

  const pass = (text.match(PASS_RE) || [])[1] || '';
  if (pass) { data.passportNo = pass; confidence.passportNo = 'high'; found.push('Passport No'); }
  const visa = VISA_KEYS.find(v => text.toLowerCase().includes(v));
  if (visa) { data.visaStatus = visa.replace(/\b\w/g, c => c.toUpperCase()); confidence.visaStatus = 'med'; found.push('Visa Status'); }
  if (/driving|licen[cs]e|lmv/i.test(text)) {
    const dl = lines.find(l => /driving|licen[cs]e/i.test(l)) || 'Driving License: Yes';
    data.drivingLicense = dl.slice(0, 80); confidence.drivingLicense = 'med'; found.push('Driving License');
  }

  const fm = text.match(/father(?:'s)?\s*name\s*[:\-]\s*([A-Za-z.\s]{3,40})/i) || text.match(/s\/o\s+([A-Za-z.\s]{3,40})/i);
  if (fm) { data.fatherName = fm[1].trim(); confidence.fatherName = 'high'; found.push("Father's Name"); }
  const mm = text.match(/mother(?:'s)?\s*name\s*[:\-]\s*([A-Za-z.\s]{3,40})/i);
  if (mm) { data.motherName = mm[1].trim(); confidence.motherName = 'high'; found.push("Mother's Name"); }

  if (!found.length) suggestions.push('Could not detect much text — try a clearer scan or type manually.');
  suggestions.push(`Auto-mapped ${found.length} field groups. Please verify highlighted fields.`);

  return { data, confidence, rawText: text.slice(0, 8000), found, missing, suggestions };
}

// Merge parsed → base (used ONLY for supplementary Certificate/ID fills)
export function mergeParsed(base: ResumeData, parsed: Partial<ResumeData>) {
  const merged: ResumeData = { ...base };
  for (const [k, v] of Object.entries(parsed)) {
    if (v === undefined || v === '') continue;
    if (Array.isArray(v) && v.length) (merged as any)[k] = v;
    else if (typeof v === 'string' && v.trim()) (merged as any)[k] = v;
  }
  return merged;
}

// Certificate / ID OCR → fill matching fields (never emits placeholder dashes)
export function remapCertificate(text: string): Partial<ResumeData> {
  const out: Partial<ResumeData> = {};
  const t = text.replace(/\s+/g, ' ');
  const name = t.match(/name\s*[:\-]?\s*([A-Za-z.\s]{4,40})/i) || t.match(/certified that\s+([A-Za-z.\s]{4,40})/i) || t.match(/this is to certify\s+([A-Za-z.\s]{4,40})/i);
  if (name) out.fullName = name[1].trim();
  const dob = t.match(DOB_RE) || t.match(DOB_LOOSE);
  if (dob) out.dob = dob[1];
  const emails = t.match(EMAIL_RE); if (emails?.[0]) out.email = emails[0];
  const phones = t.match(PHONE_RE); if (phones?.[0]) out.phone = phones[0].trim();
  const course = t.match(/(diploma|certificate|course|degree|b\.?com|b\.?tech|iti|plus two|sslc)[^.\n]{0,60}/i);
  if (course) out.certifications = [{ name: course[0].trim().slice(0, 80), issuer: '', year: (t.match(/(19|20)\d{2}/) || [])[0] || '' }];
  const aadhaar = t.match(/\b\d{4}\s?\d{4}\s?\d{4}\b/);
  if (aadhaar) out.address = ((out.address || '') + ` [Aadhaar: ${aadhaar[0]}]`).trim();
  return out;
}

/** Fresh blank form — zero demo values. */
export function blankForTemplate(): ResumeData {
  return blankResume();
}
