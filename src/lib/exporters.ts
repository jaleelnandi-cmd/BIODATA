// ─── Dual export: real DOCX + PDF + Print + WhatsApp ──────────────────────────
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, HeadingLevel, ImageRun } from 'docx';
import { saveAs } from 'file-saver';
import type { ResumeData } from '../core';
import { getPhoto, isEmptyVal, pruneEmpty } from '../core';

const teal = '0F766E';
const has = (v: unknown): boolean => !isEmptyVal(v as any);

function P(text: string, opts: { bold?: boolean; size?: number; color?: string; align?: any; spaceAfter?: number } = {}) {
  return new Paragraph({
    alignment: opts.align,
    spacing: { after: opts.spaceAfter ?? 60 },
    children: [new TextRun({ text: text || '', bold: opts.bold, size: (opts.size || 11) * 2, color: opts.color })],
  });
}
function H(text: string, color = teal) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 200, after: 100 },
    children: [new TextRun({ text: text.toUpperCase(), bold: true, size: 24, color })],
  });
}
function rowKV(k: string, v: string) {
  return new TableRow({
    children: [
      new TableCell({ width: { size: 30, type: WidthType.PERCENTAGE }, children: [P(k, { bold: true, size: 10 })] }),
      new TableCell({ width: { size: 70, type: WidthType.PERCENTAGE }, children: [P(v, { size: 10.5 })] }),
    ],
  });
}
function thinBorders() {
  const b = { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' };
  return { top: b, bottom: b, left: b, right: b, insideH: b, insideV: b };
}

async function photoRun(photo: string): Promise<ImageRun | null> {
  try {
    if (!photo?.startsWith('data:image')) return null;
    const res = await fetch(photo);
    const buf = await res.arrayBuffer();
    if (!buf.byteLength) return null;
    const head = new Uint8Array(buf.slice(0, 4));
    const isPng = head[0] === 0x89 && head[1] === 0x50;
    const ext = (photo.startsWith('data:image/png') || isPng) ? 'png' : 'jpg';
    return new ImageRun({ data: buf as any, transformation: { width: 100, height: 120 }, type: ext as any });
  } catch { return null; }
}

const fmtD = (s: string) => {
  if (!has(s)) return '';
  const t = s.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) { const [y, m, dd] = t.split('-'); return `${dd}/${m}/${y}`; }
  return t;
};

/** Strict DOCX: only present data is emitted — no placeholder dashes, no empty rows/sections. */
export async function exportDocx(raw: ResumeData, templateId: string, templateName: string) {
  const data = pruneEmpty({ ...raw });
  const kids: any[] = [];
  const ats = templateId === 'ats-cv';
  const align = ats ? AlignmentType.LEFT : AlignmentType.CENTER;
  const hcol = ats ? '000000' : teal;

  // header — name only when present (ATS forbids decorative chrome)
  if (has(data.fullName)) kids.push(P(data.fullName, { bold: true, size: ats ? 20 : 22, color: hcol, align, spaceAfter: 40 }));
  else if (!ats) kids.push(P('BIO-DATA', { bold: true, size: 22, color: teal, align, spaceAfter: 40 }));
  if (has(data.title)) kids.push(P(data.title, { size: 12, color: '475569', align }));
  const contactLine = [data.phone, data.email, [data.city, data.state].filter(v => has(v)).join(', ')].filter(v => has(v)).join('  |  ');
  if (has(contactLine)) kids.push(P(contactLine, { size: 10, color: '475569', align }));
  if (has(data.address)) kids.push(P(data.address, { size: 10, color: '64748B', align }));

  const img = await photoRun(getPhoto(data));
  if (img && !ats && ['classic-biodata', 'photo-cv', 'gulf-cv', 'profile-grid', 'minimal-biodata'].includes(templateId)) {
    kids.push(new Paragraph({ alignment: templateId === 'photo-cv' ? AlignmentType.LEFT : AlignmentType.RIGHT, children: [img] }));
  }

  // Summary / Objective
  const sumText = templateId === 'ats-cv' ? (has(data.summary) ? data.summary : data.objective) : data.objective;
  if (has(sumText)) { kids.push(H(templateId === 'ats-cv' ? 'Professional Summary' : 'Career Objective', hcol)); kids.push(P(sumText, { size: 10.5 })); }

  // Skills
  if (has(data.skills)) { kids.push(H('Skills', hcol)); kids.push(P(data.skills, { size: 10.5 })); }
  if (has(data.erpSkills) && templateId !== 'minimal-biodata') { kids.push(H(templateId === 'gulf-cv' ? 'Accounting / ERP Skills' : 'Tools & Software', hcol)); kids.push(P(data.erpSkills, { size: 10.5 })); }

  // Experience — only non-empty rows
  const expRows = (data.experience || []).filter(e => e && (has(e.title) || has(e.company) || has(e.details)));
  if (expRows.length) {
    kids.push(H(ats ? 'Professional Experience' : 'Work Experience', hcol));
    for (const e of expRows) {
      const head = [e.title, e.company].filter(v => has(v)).join(' — ') + (has(e.duration) ? `  (${e.duration})` : '');
      if (has(head)) kids.push(P(head, { bold: true, size: 11 }));
      if (has(e.location)) kids.push(P(e.location, { size: 9.5, color: '64748B', spaceAfter: 20 }));
      if (has(e.details)) kids.push(P(e.details, { size: 10.5 }));
    }
  }

  // Education — only non-empty rows, blank cells left blank
  const eduRows = (data.education || []).filter(e => e && (has(e.course) || has(e.institution) || has(e.board) || has(e.year) || has(e.percentage)));
  if (eduRows.length) {
    kids.push(H('Education', hcol));
    if (ats) {
      for (const e of eduRows) {
        const line = [e.course, e.institution, e.board].filter(v => has(v)).join(', ')
          + (has(e.year) ? ` — ${e.year}` : '') + (has(e.percentage) ? ` (${e.percentage})` : '');
        if (has(line)) kids.push(P(line, { size: 10.5 }));
      }
    } else {
      kids.push(new Table({
        width: { size: 100, type: WidthType.PERCENTAGE }, borders: thinBorders(),
        rows: [
          new TableRow({ children: ['Course', 'Institution', 'Board', 'Year', '%'].map(h => new TableCell({ shading: { fill: templateId === 'gulf-cv' ? 'FEF3C7' : 'CCFBF1' }, children: [P(h, { bold: true, size: 10 })] })) }),
          ...eduRows.map(e => new TableRow({ children: [e.course, e.institution, e.board, e.year, e.percentage].map(v => new TableCell({ children: [P(has(v) ? v : '', { size: 10 })] })) })),
        ],
      }));
    }
  }

  // Gulf extras — only present rows; skip section when nothing present
  if (templateId === 'gulf-cv') {
    const grows: [string, string][] = [
      ['Passport No.', data.passportNo], ['Passport Expiry', fmtD(data.passportExpiry)], ['Visa Status', data.visaStatus],
      ['Driving License', data.drivingLicense], ['Availability', data.availability], ['Nationality', data.nationality],
    ].filter(([, v]) => has(v)) as [string, string][];
    if (grows.length) {
      kids.push(H('Passport & Visa Details'));
      kids.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders: thinBorders(), rows: grows.map(([k, v]) => rowKV(k, v)) }));
    }
  }

  // Achievements / Projects
  if (has(data.achievements) && ['academic-cv', 'classic-biodata'].includes(templateId)) { kids.push(H('Achievements')); kids.push(P(data.achievements, { size: 10.5 })); }
  const projRows = (data.projects || []).filter(p => p && (has(p.title) || has(p.desc)));
  if (projRows.length && templateId === 'academic-cv') {
    kids.push(H('Projects'));
    for (const p of projRows) { if (has(p.title)) kids.push(P(p.title, { bold: true, size: 11 })); if (has(p.desc)) kids.push(P(p.desc, { size: 10.5 })); }
  }

  // Certifications
  const certRows = (data.certifications || []).filter(c => c && (has(c.name) || has(c.issuer) || has(c.year)));
  if (certRows.length) {
    kids.push(H('Certifications', hcol));
    for (const c of certRows) {
      const line = [c.name, c.issuer].filter(v => has(v)).join(' — ') + (has(c.year) ? ` (${c.year})` : '');
      if (has(line)) kids.push(P(`•  ${line}`, { size: 10.5, spaceAfter: 40 }));
    }
  }

  // Personal details table (biodata styles) — present rows only
  if (['classic-biodata', 'minimal-biodata', 'profile-grid'].includes(templateId)) {
    const rows: [string, string][] = [
      ['Full Name', data.fullName], ["Father's Name", data.fatherName], ["Mother's Name", data.motherName],
      ['Date of Birth', fmtD(data.dob)], ['Gender', data.gender],
      ['Marital Status', data.maritalStatus], ['Nationality', data.nationality], ['Languages', data.languages],
    ];
    if (templateId === 'classic-biodata') rows.splice(6, 0, ['Religion', data.religion], ['Blood Group', data.bloodGroup]);
    const present = rows.filter(([, v]) => has(v)) as [string, string][];
    if (present.length) {
      kids.push(H(templateId === 'profile-grid' ? 'Profile Summary' : 'Personal Details'));
      kids.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders: thinBorders(), rows: present.map(([k, v]) => rowKV(k, v)) }));
    }
  }

  // References — only present rows, only present parts
  const refRows = (data.references || []).filter(r => r && (has(r.name) || has(r.phone) || has(r.relation)));
  if (refRows.length && templateId === 'academic-cv') {
    kids.push(H('References'));
    for (const r of refRows) {
      const line = [r.name, r.relation, r.phone, r.address].filter(v => has(v)).join(' | ');
      if (has(line)) kids.push(P(line, { size: 10.5 }));
    }
  }

  // Declaration — only when content or sign-off bits exist
  if (templateId !== 'ats-cv' && (has(data.declaration) || has(data.place) || has(data.date) || has(data.signatureName) || has(data.fullName))) {
    kids.push(H('Declaration'));
    if (has(data.declaration)) kids.push(P(data.declaration, { size: 10.5 }));
    const pd = [has(data.place) ? `Place: ${data.place}` : '', has(data.date) ? `Date: ${fmtD(data.date)}` : ''].filter(Boolean).join('      ');
    if (has(pd)) kids.push(P(pd, { size: 10.5 }));
    if (has(data.signatureName) || has(data.fullName)) kids.push(P(data.signatureName || data.fullName, { bold: true, size: 11, align: AlignmentType.RIGHT }));
  }

  const doc = new Document({
    creator: 'BioData Generator PWA', title: `${data.fullName || 'Resume'} — ${templateName}`,
    sections: [{ properties: { page: { margin: { top: 700, bottom: 700, left: 800, right: 800 } } }, children: kids }],
  });
  const blob = await Packer.toBlob(doc);
  const fname = `${(data.fullName || 'resume').replace(/[^\w\-]+/g, '_')}_${templateId}.docx`;
  saveAs(blob, fname);
  return { blob, fname };
}

// ---------- PDF via html2canvas + jsPDF ----------
export async function exportPdf(elementId: string, filename: string, onStep?: (s: string) => void) {
  onStep?.('Rendering pages…');
  const el = document.getElementById(elementId);
  if (!el) throw new Error('Print element not found');
  let html2canvas: any;
  try { html2canvas = (await import('html2canvas-pro')).default; }
  catch { html2canvas = (await import('html2canvas')).default; }
  const { jsPDF } = await import('jspdf');
  const canvas = await html2canvas(el, { scale: 2.2, useCORS: true, backgroundColor: '#ffffff', logging: false });
  onStep?.('Compressing PDF…');
  const img = canvas.toDataURL('image/jpeg', 0.92);
  const pdf = new jsPDF('p', 'mm', 'a4');
  const pw = 210, ph = 297;
  const imgW = pw, imgH = (canvas.height * pw) / canvas.width;
  let hLeft = imgH, pos = 0;
  pdf.addImage(img, 'JPEG', 0, pos, imgW, imgH);
  hLeft -= ph;
  while (hLeft > 1) { pos -= ph; pdf.addPage(); pdf.addImage(img, 'JPEG', 0, pos, imgW, imgH); hLeft -= ph; }
  pdf.save(filename);
  return filename;
}

// ---------- Print ----------
export function printNow() { setTimeout(() => window.print(), 80); }

// ---------- WhatsApp share ----------
export async function shareWhatsApp(data: ResumeData, templateName: string, fileBlob?: Blob | null, fileName?: string) {
  const msg = `Hello! My Bio-Data / Resume (${templateName}) — ${data.fullName || ''}${data.phone ? ' | ' + data.phone : ''}. Please find my resume attached. Thank you! 🙏\n\n(ഹലോ! എന്റെ ബയോഡാറ്റ അയക്കുന്നു — ${data.fullName || ''})`;
  try {
    if (fileBlob && fileName && (navigator as any).canShare) {
      const file = new File([fileBlob], fileName, { type: fileBlob.type || 'application/pdf' });
      if ((navigator as any).canShare({ files: [file] })) {
        await (navigator as any).share({ title: 'My Resume', text: msg, files: [file] });
        return { mode: 'native-file' as const };
      }
    }
    if ((navigator as any).share) {
      await (navigator as any).share({ title: 'My Resume', text: msg });
      return { mode: 'native-text' as const };
    }
  } catch (e) { /* user cancelled or unsupported → fallback */ }
  window.open(`https://wa.me/?text=${encodeURIComponent(msg + '\n\n📌 Note: please attach the downloaded PDF/DOCX file in chat (ബയോഡാറ്റ PDF ചാറ്റിൽ attach ചെയ്യൂ).')}`, '_blank');
  return { mode: 'wa-link' as const };
}
