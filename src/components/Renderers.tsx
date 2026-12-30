import type { ResumeData } from '../core';
import { getPhoto, hasVal, isEmptyVal } from '../core';

// Strict helpers: only render data that is actually present.
const has = (v: unknown): boolean => !isEmptyVal(v as any) && (Array.isArray(v) ? hasVal(v) : true);
const photoOf = (d: ResumeData): string => getPhoto(d);
const fmtDate = (d: string) => {
  if (!d || isEmptyVal(d)) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) { const [y, m, dd] = d.split('-'); return `${dd}/${m}/${y}`; }
  return d.trim();
};
const joinAddr = (...parts: unknown[]) => parts.filter(p => !isEmptyVal(p)).join(', ');
const eduRows = (d: ResumeData) => (d.education || []).filter(e => e && (has(e.course) || has(e.institution) || has(e.board) || has(e.year) || has(e.percentage)));
const hasExtraDetails = (d: ResumeData) => {
  const expCount = (d.experience || []).filter((e: any) => e && (e.role || e.jobTitle || e.position || e.title || e.company)).length;
  const projCount = (d.projects || []).filter((e: any) => e && (e.title || e.name || e.desc)).length;
  const certCount = (d.certifications || []).filter((e: any) => e && (e.title || e.name || e.issuer)).length;
  const hasPassport = Boolean((d.passportNo || d.visaStatus || '').trim());
  return expCount >= 2 || projCount >= 2 || certCount >= 2 || (hasPassport && expCount >= 1);
};
const expRows = (d: ResumeData) => (d.experience || []).filter(e => e && (has(e.title) || has(e.company) || has(e.details)));
const projRows = (d: ResumeData) => (d.projects || []).filter(p => p && (has(p.title) || has(p.desc)));
const certRows = (d: ResumeData) => (d.certifications || []).filter(c => c && (has(c.name) || has(c.issuer) || has(c.year)));
const refRows = (d: ResumeData) => (d.references || []).filter(r => r && (has(r.name) || has(r.phone) || has(r.relation)));
const skillList = (d: ResumeData, extra = '') => ((extra ? extra + ',' : '') + (d.skills || '')).split(/[,\n•]+/).map(s => s.trim()).filter(s => !isEmptyVal(s));

/* ═══════════ 1 · CLASSIC 2-PAGE BIO-DATA ═══════════ */
export function ClassicBioData({ d }: { d: ResumeData }) {
  const photo = photoOf(d);
  const rows: [string, string][] = [
    ['Full Name', d.fullName],
    ["Father's Name", d.fatherName],
    ["Mother's Name", d.motherName],
    ['Date of Birth', fmtDate(d.dob) + (has(d.age) ? `  (Age: ${d.age.trim()})` : '')],
    ['Gender', d.gender],
    ['Marital Status', d.maritalStatus],
    ['Nationality', d.nationality],
    ['Religion', d.religion],
    ['Blood Group', d.bloodGroup],
    ['Languages Known', d.languages],
    ['Address', joinAddr(d.address, d.city, d.pin ? `PIN ${d.pin.trim()}` : '')],
    ['Phone', joinAddr(d.phone, d.altPhone)],
    ['Email', d.email],
  ].filter(([, v]) => has(v)) as [string, string][];
  const edu = eduRows(d);
  const showDecl = has(d.declaration) || has(d.place) || has(d.date) || has(d.signatureName) || has(d.fullName);
  return (
    <div className="relative bg-white px-8 py-7 text-slate-900" style={{ fontFamily: 'Georgia, serif' }}>
      <div className="border-[3px] border-double border-teal-800 px-6 py-5">
        <p className="text-center text-[11px] tracking-[0.35em] text-teal-700 font-bold">• BIO-DATA •</p>
        <h1 className="mt-1 text-center text-[30px] font-extrabold tracking-wide text-teal-950">BIO-DATA</h1>
        <div className="mx-auto mt-2 h-[3px] w-40 bg-teal-700" />
      </div>
      {photo && <img src={photo} alt="" className="absolute right-8 top-[118px] h-[118px] w-[100px] border-2 border-teal-800 bg-white object-cover p-[3px]" />}
      {rows.length > 0 && (
        <>
          <h2 className="mb-1 mt-6 border-b-2 border-teal-700 pb-1 text-[15px] font-extrabold uppercase tracking-wider text-teal-900">Personal Information <span className="ml-1 text-[11px] font-normal normal-case text-slate-500">വ്യക്തിഗത വിവരങ്ങൾ</span></h2>
          <table className="mt-2 w-full border-collapse border border-slate-300">
            <tbody>
              {rows.map(([k, v]) => (
                <tr key={k} className="border-b border-slate-200">
                  <td className="w-[38%] bg-teal-50/70 px-3 py-[7px] text-[12.5px] font-bold text-teal-950">{k}</td>
                  <td className="px-3 py-[7px] text-[12.5px] text-slate-800">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      {edu.length > 0 && (
        <>
          <h2 className="mb-1 mt-6 border-b-2 border-teal-700 pb-1 text-[15px] font-extrabold uppercase tracking-wider text-teal-900">Academic Qualifications</h2>
          <table className="mt-2 w-full border-collapse text-center text-[12px]">
            <thead><tr className="bg-teal-800 text-white">{['Course / Examination', 'Institution', 'Board / University', 'Year', '% / Grade'].map(h => <th key={h} className="border border-teal-900 px-2 py-2 text-[11.5px] font-bold">{h}</th>)}</tr></thead>
            <tbody>{edu.map((e, i) => (
              <tr key={i} className={i % 2 ? 'bg-teal-50/50' : ''}>{[e.course, e.institution, e.board, e.year, e.percentage].map((v, j) => <td key={j} className="border border-slate-300 px-2 py-[7px]">{isEmptyVal(v) ? '' : v}</td>)}
              </tr>))}</tbody>
          </table>
        </>
      )}
      {has(d.hobbies) && (<><h2 className="mb-1 mt-6 border-b-2 border-t break-before-pageeal-700 pb-1 text-[15px] font-extrabold uppercase tracking-wider text-teal-900">Hobbies</h2><p className="mt-2 text-[12.5px]">{d.hobbies}</p></>)}
      {showDecl && (
        <>
          <h2 className="mb-1 mt-6 border-b-2 border-teal-700 pb-1 text-[15px] font-extrabold uppercase tracking-wider text-teal-900">Declaration</h2>
          {has(d.declaration) && <p className="mt-2 text-[12.5px] leading-relaxed">{d.declaration}</p>}
          <div className="mt-8 flex items-end justify-between text-[13px]">
            <div>
              {has(d.place) && <p>Place: <b>{d.place}</b></p>}
              {has(d.date) && <p className="mt-1">Date: <b>{fmtDate(d.date)}</b></p>}
            </div>
            {(has(d.signatureName) || has(d.fullName)) && (
              <div className="text-center"><div className="mb-8" /><p className="border-t border-slate-800 px-8 pt-1 font-bold">({d.signatureName || d.fullName})</p><p className="text-[11px] text-slate-500">Signature</p></div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/* ═══════════ 2 · PHOTO CV ═══════════ */
export function PhotoCV({ d }: { d: ResumeData }) {
  const photo = photoOf(d);
  const edu = eduRows(d);
  const exp = expRows(d);
  const skills = skillList(d);
  const addr = joinAddr(d.address, d.city, d.pin);
  return (
    <div className="bg-white text-slate-900">
      <div className="flex gap-5 bg-gradient-to-r from-blue-950 via-blue-900 to-blue-700 px-7 py-6 text-white">
        {photo && <img src={photo} className="h-[128px] w-[108px] shrink-0 border-[3px] border-white/90 object-cover shadow-lg" alt="" />}
        <div className="min-w-0 flex-1">
          {has(d.fullName) && <h1 className="text-[27px] font-extrabold leading-tight tracking-tight">{d.fullName}</h1>}
          {has(d.title) && <p className="mt-0.5 inline-block bg-amber-400 px-2.5 py-[3px] text-[12px] font-extrabold uppercase tracking-widest text-blue-950">{d.title}</p>}
          <div className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-[3px] text-[12px] text-blue-50">
            {has(d.phone) && <p>☎ {d.phone}</p>}{has(d.email) && <p>✉ {d.email}</p>}
            {has(addr) && <p className="col-span-2">⌂ {addr}</p>}
            {has(d.dob) && <p>DOB: {fmtDate(d.dob)}</p>}
            {has(d.languages) && <p>Lang: {d.languages}</p>}
          </div>
        </div>
      </div>
      <div className="px-7 py-5">
        {has(d.objective) && (<><Sec2 title="Career Objective" /><p className="rounded-lg border-l-4 border-blue-700 bg-blue-50 px-3 py-2 text-[12.5px] leading-relaxed text-slate-700">{d.objective}</p></>)}
        {edu.length > 0 && (
          <><Sec2 title="Education" />
          <div className="space-y-2">{edu.map((e, i) => (
            <div key={i} className="flex items-start gap-3 rounded-lg border border-slate-200 px-3 py-2">
              {has(e.year) && <span className="mt-[2px] rounded bg-blue-700 px-2 py-[2px] text-[11px] font-bold text-white">{e.year}</span>}
              <div><p className="text-[13px] font-bold">{e.course || e.institution}</p><p className="text-[11.5px] text-slate-500">{[e.institution && e.course ? e.institution : '', e.board, e.percentage].filter(v => has(v)).join(' • ')}</p></div>
            </div>))}</div></>
        )}
        {skills.length > 0 && (<><Sec2 title="Skills" /><div className="flex flex-wrap gap-1.5">{skills.map((s, i) => <span key={i} className="rounded-full bg-slate-900 px-3 py-[5px] text-[11.5px] font-semibold text-white">{s}</span>)}</div></>)}
        {has(d.strengths) && (<><Sec2 title="Strengths" /><p className="text-[12.5px] text-slate-700">{d.strengths}</p></>)}
        {exp.length > 0 && (<><Sec2 title="Experience" />
          <div className="space-y-2">{exp.map((e, i) => (
            <div key={i} className="border-l-[3px] border-amber-400 pl-3">
              <p className="text-[13px] font-bold">{e.title}{has(e.company) && <span className="font-normal text-slate-500"> @ {e.company}</span>}</p>
              {has(e.duration) && <p className="text-[11px] font-semibold text-blue-700">{e.duration}</p>}
              {has(e.details) && <p className="text-[12px] text-slate-600">{e.details}</p>}
            </div>))}</div></>)}
        {(has(d.place) || has(d.date) || has(d.signatureName) || has(d.fullName)) && (
          <div className="mt-6 flex justify-between border-t border-slate-200 pt-3 text-[12px] text-slate-600">
            <p>{[has(d.place) ? `Place: ${d.place}` : '', has(d.date) ? `Date: ${fmtDate(d.date)}` : ''].filter(Boolean).join(' • ')}</p>
            {(has(d.signatureName) || has(d.fullName)) && <p className="font-bold text-slate-900">{d.signatureName || d.fullName}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
const Sec2 = ({ title }: { title: string }) => (
  <h2 className="mb-2 mt-5 flex items-center gap-2 text-[13.5px] font-extrabold uppercase tracking-widest text-blue-900"><span className="inline-block h-[14px] w-[5px] rounded bg-amber-400" />{title}</h2>
);

/* ═══════════ 3 · GULF / ACCOUNTS CV ═══════════ */
export function GulfCV({ d }: { d: ResumeData }) {
  const photo = photoOf(d);
  const edu = eduRows(d);
  const exp = expRows(d);
  const skills = skillList(d, d.erpSkills);
  const gulfCells: [string, string][] = [
    ['Passport No.', d.passportNo], ['Visa Status', d.visaStatus], ['Driving License', d.drivingLicense],
    ['Nationality', d.nationality], ['DOB', fmtDate(d.dob)], ['Availability', d.availability],
  ].filter(([, v]) => has(v)) as [string, string][];
  const headerContact = [has(d.phone) ? `☎ ${d.phone}` : '', has(d.email) ? `✉ ${d.email}` : '', joinAddr(d.address, d.city) ? `⌂ ${joinAddr(d.address, d.city)}` : ''].filter(Boolean).join('  •  ');
  return (
    <div className="bg-white text-slate-900">
      <div className="border-b-[5px] border-amber-500 bg-[#1c1005] px-7 py-6 text-white">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.3em] text-amber-400">CURRICULUM VITAE</p>
            {has(d.fullName) && <h1 className="mt-1 text-[28px] font-extrabold leading-tight">{d.fullName}</h1>}
            {has(d.title) && <p className="text-[15px] font-semibold text-amber-200">{d.title}</p>}
            {has(headerContact) && <p className="mt-2 text-[12px] text-stone-300">{headerContact}</p>}
          </div>
          {photo && <img src={photo} className="h-[118px] w-[100px] shrink-0 border-2 border-amber-400 object-cover" alt="" />}
        </div>
      </div>
      <div className="px-7 py-5">
        {gulfCells.length > 0 && (
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-center">
            {gulfCells.map(([k, v]) => (
              <div key={k} className="rounded-lg bg-white px-2 py-1.5 shadow-sm"><p className="text-[9.5px] font-extrabold uppercase tracking-wider text-amber-700">{k}</p><p className="truncate text-[11.5px] font-bold">{v}</p></div>))}
          </div>
        )}
        {has(d.objective) && (<><SecG title="Career Objective" /><p className="text-[12.5px] leading-relaxed text-slate-700">{d.objective}</p></>)}
        {skills.length > 0 && (
          <><SecG title="Accounting & ERP Skills" />
          <div className="flex flex-wrap gap-1.5">{skills.slice(0, 14).map((s, i) => <span key={i} className={`rounded-md px-2.5 py-[5px] text-[11.5px] font-bold ${i < 5 ? 'bg-amber-500 text-white' : 'border border-amber-400 bg-amber-50 text-amber-900'}`}>{s}</span>)}</div></>
        )}
        {exp.length > 0 && (
          <><SecG title="Work Experience" />
          <div className="space-y-2.5">{exp.map((e, i) => (
            <div key={i} className="rounded-lg border border-stone-200 bg-stone-50/60 p-3">
              <div className="flex items-start justify-between gap-2"><p className="text-[13.5px] font-extrabold">{e.title || e.company}</p>{has(e.duration) && <span className="shrink-0 rounded bg-stone-900 px-2 py-[3px] text-[10.5px] font-bold text-amber-300">{e.duration}</span>}</div>
              {(has(e.company) && has(e.title)) || has(e.location) ? <p className="text-[12px] font-semibold text-amber-700">{[has(e.title) ? e.company : '', e.location].filter(v => has(v)).join(' • ')}</p> : null}
              {has(e.details) && <p className="mt-1 text-[12px] leading-relaxed text-slate-600">{e.details}</p>}
            </div>))}</div></>
        )}
        {edu.length > 0 && (
          <><SecG title="Education" />
          <table className="w-full border-collapse text-[11.5px]"><thead><tr className="bg-stone-900 text-amber-300">{['Course', 'Institution', 'Year', '%'].map(h => <th key={h} className="border border-stone-700 px-2 py-1.5">{h}</th>)}</tr></thead>
            <tbody>{edu.map((e, i) => <tr key={i} className={i % 2 ? 'bg-amber-50/60' : ''}>{[e.course, e.institution, e.year, e.percentage].map((v, j) => <td key={j} className="border border-stone-300 px-2 py-1.5">{isEmptyVal(v) ? '' : v}</td>)}</tr>)}</tbody></table></>
        )}
        {has(d.declaration) && (<><h2 className="mb-1 mt-5 text-[13px] font-extrabold uppercase tracking-widest text-stone-800">Declaration</h2><p className="text-[11.5px] italic text-slate-600">{d.declaration}</p></>)}
        {(has(d.place) || has(d.date) || has(d.signatureName) || has(d.fullName)) && (
          <div className="mt-5 flex justify-between border-t-2 border-amber-500 pt-3 text-[12px]">
            <p>{[has(d.place) ? `Place: ${d.place}` : '', has(d.date) ? `Date: ${fmtDate(d.date)}` : ''].filter(Boolean).join(' • ')}</p>
            {(has(d.signatureName) || has(d.fullName)) && <p className="text-right font-extrabold">{d.signatureName || d.fullName}<br /><span className="text-[10px] font-normal text-slate-500">Signature</span></p>}
          </div>
        )}
      </div>
    </div>
  );
}
const SecG = ({ title }: { title: string }) => (
  <h2 className="mb-2 mt-5 border-b-2 border-amber-500 pb-1 text-[13.5px] font-extrabold uppercase tracking-widest text-stone-900"><span className="mr-2 inline-block h-2.5 w-2.5 rotate-45 bg-amber-500" />{title}</h2>
);

/* ═══════════ 4 · PROFILE GRID CV ═══════════ */
export function ProfileGridCV({ d }: { d: ResumeData }) {
  const photo = photoOf(d);
  const cells: [string, string][] = [
    ['Full Name', d.fullName], ['Date of Birth', fmtDate(d.dob)], ['Gender', d.gender],
    ['Languages', d.languages], ['Marital Status', d.maritalStatus], ['Nationality', d.nationality],
  ].filter(([, v]) => has(v)) as [string, string][];
  const contactRows: [string, string][] = [
    ['Phone', d.phone], ['WhatsApp', d.whatsapp || d.phone], ['Email', d.email],
    ['Address', joinAddr(d.address, d.city, d.pin)],
  ].filter(([, v]) => has(v)) as [string, string][];
  const edu = eduRows(d);
  const exp = expRows(d);
  const skills = skillList(d);
  return (
    <div className="bg-white text-slate-900">
      <div className="bg-gradient-to-br from-violet-950 via-purple-900 to-fuchsia-800 px-7 pb-16 pt-6 text-white">
        <div className="flex items-center gap-4">
          {photo && <img src={photo} className="h-[92px] w-[80px] rounded-2xl border-[3px] border-white/80 object-cover shadow-xl" alt="" />}
          <div><p className="text-[11px] font-bold tracking-[0.3em] text-fuchsia-200">PROFILE • RESUME</p>
            {has(d.fullName) && <h1 className="text-[26px] font-extrabold leading-tight">{d.fullName}</h1>}
            {has(d.title) && <p className="text-[13px] font-semibold text-fuchsia-100">{d.title}</p>}</div>
        </div>
      </div>
      <div className="px-7">
        {cells.length > 0 && (
          <div className="-mt-10 grid grid-cols-3 gap-2">
            {cells.map(([k, v]) => <div key={k} className="rounded-xl border border-violet-200 bg-white px-3 py-2.5 shadow-md"><p className="text-[9.5px] font-extrabold uppercase tracking-widest text-violet-600">{k}</p><p className="truncate text-[12.5px] font-bold text-slate-900">{v}</p></div>)}
          </div>
        )}
        {contactRows.length > 0 && (
          <div className="mt-3 rounded-xl bg-slate-900 p-4 text-white">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.25em] text-fuchsia-300">✉ Contact Me</p>
            <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-[12px]">
              {contactRows.map(([k, v]) => <p key={k}><b>{k}:</b> {v}</p>)}
            </div>
          </div>
        )}
        {has(d.objective) && (<><SecP title="Career Objective" /><p className="rounded-lg bg-violet-50 px-3 py-2 text-[12.5px] leading-relaxed text-slate-700">{d.objective}</p></>)}
        {skills.length > 0 && (<><SecP title="Skills" /><div className="flex flex-wrap gap-1.5">{skills.map((s, i) => <span key={i} className="rounded-lg bg-gradient-to-r from-violet-700 to-fuchsia-600 px-2.5 py-[5px] text-[11.5px] font-bold text-white">{s}</span>)}</div></>)}
        {edu.length > 0 && (
          <><SecP title="Education" />
          <div className="space-y-1.5">{edu.map((e, i) => <div key={i} className="flex justify-between gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-[12px]"><p><b>{e.course || e.institution}</b>{has(e.course) && has(e.institution) && <span className="text-slate-500"> • {e.institution}</span>}</p>{has(e.year) && <span className="shrink-0 font-bold text-violet-700">{e.year}</span>}</div>)}</div></>
        )}
        {exp.length > 0 && (<><SecP title="Experience" />{exp.map((e, i) => <div key={i} className="mb-1.5 rounded-lg border-l-4 border-fuchsia-500 bg-fuchsia-50/60 px-3 py-1.5 text-[12px]"><p><b>{e.title}</b>{has(e.company) && <> @ {e.company}</>}{has(e.duration) && <span className="text-violet-700"> ({e.duration})</span>}</p>{has(e.details) && <p className="text-slate-600">{e.details}</p>}</div>)}</>)}
        {(has(d.place) || has(d.date) || has(d.signatureName) || has(d.fullName)) && (
          <div className="mt-5 flex justify-between border-t border-slate-200 pb-6 pt-3 text-[12px] text-slate-600">
            <p>{[d.place, fmtDate(d.date)].filter(v => has(v)).join(' • ')}</p>
            {(has(d.signatureName) || has(d.fullName)) && <p className="font-bold text-slate-900">{d.signatureName || d.fullName}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
const SecP = ({ title }: { title: string }) => (
  <h2 className="mb-2 mt-5 text-[13px] font-extrabold uppercase tracking-[0.2em] text-violet-900">◈ {title}</h2>
);

/* ═══════════ 5 · ACADEMIC & REFERENCE CV ═══════════ */
export function AcademicCV({ d }: { d: ResumeData }) {
  const edu = eduRows(d);
  const exp = expRows(d);
  const proj = projRows(d);
  const refs = refRows(d);
  const addrLine = joinAddr(d.address, d.city, d.state, d.pin);
  const contactLine = [addrLine, d.phone, d.email].filter(v => has(v)).join('  |  ');
  const profileBits: [string, string][] = [
    ['DOB', fmtDate(d.dob)], ['Gender', d.gender], ['Marital Status', d.maritalStatus],
    ['Nationality', d.nationality], ['Languages', d.languages],
  ].filter(([, v]) => has(v)) as [string, string][];
  return (
    <div className="bg-white px-8 py-7 text-slate-900" style={{ fontFamily: 'Georgia, serif' }}>
      <div className="border-b-[3px] border-cyan-800 pb-4 text-center">
        {has(d.fullName) && <h1 className="text-[29px] font-extrabold tracking-tight text-cyan-950">{d.fullName}</h1>}
        {has(d.title) && <p className="text-[14px] italic text-cyan-700">{d.title}</p>}
        {has(contactLine) && <p className="mt-1.5 text-[12px] text-slate-600">{contactLine}</p>}
      </div>
      {has(d.objective) && (<><SecA title="Career Objective" /><p className="text-[12.5px] leading-relaxed">{d.objective}</p></>)}
      {edu.length > 0 && (
        <><SecA title="Educational Qualifications" />
        <table className="w-full border-collapse text-[12px]"><thead><tr className="bg-cyan-800 text-white">{['Examination', 'Institution', 'Board/University', 'Year', '%'].map(h => <th key={h} className="border border-cyan-900 px-2 py-2 text-[11px]">{h}</th>)}</tr></thead>
          <tbody>{edu.map((e, i) => <tr key={i} className={i % 2 ? 'bg-cyan-50/60' : ''}>{[e.course, e.institution, e.board, e.year, e.percentage].map((v, j) => <td key={j} className="border border-slate-300 px-2 py-[7px]">{isEmptyVal(v) ? '' : v}</td>)}</tr>)}</tbody></table></>
      )}
      {exp.length > 0 && (<><SecA title="Professional Experience" />{exp.map((e, i) => <div key={i} className="mb-2"><p className="text-[13px] font-bold text-cyan-950">{e.title}{has(e.company) && <> — <span className="font-normal italic">{e.company}</span></>}{has(e.duration) && <span className="text-[11px] font-normal text-slate-500"> ({e.duration})</span>}</p>{has(e.details) && <p className="text-[12px] text-slate-600">{e.details}</p>}</div>)}</>)}
      {has(d.achievements) && (<><SecA title="Achievements & Awards" /><div className="space-y-1">{d.achievements.split('\n').map(a => a.trim()).filter(a => !isEmptyVal(a)).map((a, i) => <p key={i} className="text-[12.5px]">🏅 {a.replace(/^[•\-*]\s*/, '')}</p>)}</div></>)}
      {proj.length > 0 && (<><SecA title="Academic Projects" />{proj.map((p, i) => <div key={i} className="mb-1.5 rounded border border-cyan-200 bg-cyan-50/50 px-3 py-1.5"><p className="text-[12.5px] font-bold text-cyan-900">{i + 1}. {p.title}</p>{has(p.desc) && <p className="text-[12px] text-slate-600">{p.desc}</p>}</div>)}</>)}
      {has(d.skills) && (<><SecA title="Skills" /><p className="text-[12.5px]">{d.skills}</p></>)}
      {refs.length > 0 && (<><SecA title="References" /><div className="grid grid-cols-2 gap-2">{refs.map((r, i) => <div key={i} className="rounded border border-slate-300 px-3 py-2 text-[12px]"><p className="font-bold">{r.name}</p>{has(r.relation) && <p className="text-slate-500">{r.relation}</p>}{has(r.phone) && <p>{r.phone}</p>}{has(r.address) && <p className="text-[11px] text-slate-500">{r.address}</p>}</div>)}</div></>)}
      {profileBits.length > 0 && (
        <><SecA title="Personal Profile" />
        <p className="text-[12.5px] leading-loose">{profileBits.map(([k, v], i) => <span key={k}>{i > 0 && <>&nbsp;&nbsp;•&nbsp;&nbsp;</>}{k}: <b>{v}</b></span>)}</p></>
      )}
      {has(d.declaration) && (<><SecA title="Declaration" /><p className="text-[12.5px] italic">{d.declaration}</p></>)}
      {(has(d.place) || has(d.date) || has(d.signatureName) || has(d.fullName)) && (
        <div className="mt-6 flex justify-between text-[13px]">
          <div>{has(d.place) && <p>Place: <b>{d.place}</b></p>}{has(d.date) && <p>Date: <b>{fmtDate(d.date)}</b></p>}</div>
          {(has(d.signatureName) || has(d.fullName)) && <p className="text-right font-bold">({d.signatureName || d.fullName})</p>}
        </div>
      )}
    </div>
  );
}
const SecA = ({ title }: { title: string }) => (
  <h2 className="mb-2 mt-5 bg-cyan-800/10 px-2 py-1 text-[14px] font-extrabold uppercase tracking-wider text-cyan-950" style={{ borderLeft: '5px solid #0e7490' }}>{title}</h2>
);

/* ═══════════ 6 · MINIMAL BIO-DATA ═══════════ */
export function MinimalBioData({ d }: { d: ResumeData }) {
  const photo = photoOf(d);
  const personal: [string, string][] = [
    ["Father's Name", d.fatherName], ['Date of Birth', fmtDate(d.dob)], ['Gender', d.gender],
    ['Marital Status', d.maritalStatus], ['Languages', d.languages],
  ].filter(([, v]) => has(v)) as [string, string][];
  const edu = eduRows(d);
  const exp = expRows(d);
  const contactLine = [d.phone, d.email].filter(v => has(v)).join('  •  ');
  const addrLine = joinAddr(d.address, d.city, d.pin);
  return (
    <div className="bg-white px-9 py-8 text-slate-900">
      <div className="flex items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
        <div><p className="text-[10px] font-bold tracking-[0.35em] text-slate-500">BIO-DATA</p>
          {has(d.fullName) && <h1 className="mt-1 text-[26px] font-extrabold tracking-tight">{d.fullName}</h1>}
          {has(contactLine) && <p className="mt-1 text-[12.5px] text-slate-600">{contactLine}</p>}
          {has(addrLine) && <p className="text-[12.5px] text-slate-600">{addrLine}</p>}</div>
        {photo && <img src={photo} className="h-[110px] w-[92px] shrink-0 rounded-lg border border-slate-300 object-cover" alt="" />}
      </div>
      {personal.length > 0 && (
        <><h2 className="mb-1 mt-5 text-[11px] font-extrabold uppercase tracking-[0.25em] text-slate-400">Personal</h2>
        <div className="divide-y divide-slate-100">
          {personal.map(([k, v]) => <div key={k} className="flex gap-3 py-[4px] text-[12.5px]"><span className="w-32 shrink-0 font-semibold text-slate-500">{k}</span><span className="font-medium text-slate-900">{v}</span></div>)}
        </div></>
      )}
      {has(d.skills) && (<><h2 className="mb-1 mt-5 text-[11px] font-extrabold uppercase tracking-[0.25em] text-slate-400">Work Known / Skills</h2><p className="text-[12.5px]">{d.skills}</p></>)}
      {edu.length > 0 && (<><h2 className="mb-1 mt-5 text-[11px] font-extrabold uppercase tracking-[0.25em] text-slate-400">Education</h2>
        {edu.map((e, i) => <p key={i} className="py-[3px] text-[12.5px]"><b>{e.course || e.institution}</b>{[has(e.course) ? e.institution : '', e.year, e.percentage].filter(v => has(v)).length > 0 && <span className="text-slate-500"> — {[has(e.course) ? e.institution : '', e.year, e.percentage].filter(v => has(v)).join(' • ')}</span>}</p>)}</>)}
      {exp.length > 0 && (<><h2 className="mb-1 mt-5 text-[11px] font-extrabold uppercase tracking-[0.25em] text-slate-400">Experience</h2>
        {exp.map((e, i) => <p key={i} className="py-[3px] text-[12.5px]"><b>{e.title}</b>{has(e.company) && <> @ {e.company}</>}{has(e.duration) && <span className="text-slate-500"> ({e.duration})</span>}</p>)}</>)}
      {(has(d.place) || has(d.date) || has(d.signatureName) || has(d.fullName)) && (
        <div className="mt-8 flex justify-between border-t border-slate-200 pt-3 text-[12px] text-slate-500">
          <p>{[d.place, fmtDate(d.date)].filter(v => has(v)).join(' • ')}</p>
          {(has(d.signatureName) || has(d.fullName)) && <p className="font-bold text-slate-800">{d.signatureName || d.fullName}</p>}
        </div>
      )}
    </div>
  );
}

/* ═══════════ 7 · ATS CV (parser-safe, single column) ═══════════ */
export function ATSCV({ d }: { d: ResumeData }) {
  const edu = eduRows(d);
  const declText = (d.declaration || '').trim() || 'I hereby declare that all the information furnished above is true and correct to the best of my knowledge and belief.';
  const exp = expRows(d);
  const certs = certRows(d);
  const summary = has(d.summary) ? d.summary : (has(d.objective) ? d.objective : '');
  const contactBits = [joinAddr(d.address, d.city, d.state), has(d.phone) ? `Phone: ${d.phone}` : '', has(d.email) ? `Email: ${d.email}` : '', has(d.languages) ? `Languages: ${d.languages}` : ''].filter(v => has(v));
  return (
    <div className="bg-white px-10 py-8 text-black" style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}>
      {has(d.fullName) && <h1 className="text-[26px] font-bold leading-tight">{d.fullName}</h1>}
      {has(d.title) && <p className="mt-[2px] text-[14px] font-bold text-neutral-700">{d.title}</p>}
      {contactBits.length > 0 && <div className="mt-2 space-y-0.5 border-b-2 border-black pb-3 text-[11.5px] leading-snug">{contactBits.map((item, i) => <p key={i}>{item}</p>)}</div>}
      {has(summary) && (<><ATS title="Professional Summary" /><p className="text-[11.5px] leading-[1.65]">{summary}</p></>)}
      {has(d.skills) && (<><ATS title="Skills" /><p className="text-[11.5px] leading-[1.65]">{d.skills}</p></>)}
      {has(d.erpSkills) && <p className="mt-1 text-[11.5px] leading-[1.65]"><b>Tools:</b> {d.erpSkills}</p>}
      {exp.length > 0 && (
        <><ATS title="Professional Experience" />
        {exp.map((e, i) => (
          <div key={i} className="avoid-break mb-3">
            <p className="text-[12.5px] font-bold">{[e.title, e.company].filter(v => has(v)).join(' | ')}</p>
            {[e.location, e.duration].filter(v => has(v)).length > 0 && <p className="text-[11px] italic text-neutral-600">{[e.location, e.duration].filter(v => has(v)).join(' | ')}</p>}
            {has(e.details) && <p className="mt-[2px] text-[11.5px] leading-[1.6]">- {e.details}</p>}
          </div>))}</>
      )}
      {edu.length > 0 && (
        <><ATS title="Education" />
        {edu.map((e, i) => <p key={i} className="mb-1 text-[11.5px]"><b>{e.course || e.institution}</b>{has(e.course) && has(e.institution) ? `, ${e.institution}` : ''}{has(e.board) ? `, ${e.board}` : ''}{has(e.year) ? ` — ${e.year}` : ''}{has(e.percentage) ? ` (${e.percentage})` : ''}</p>)}</>
      )}
      {has(d.hobbies) && !hasExtraDetails(d) && (<><ATS title="Hobbies & Interests" /><p className="text-[11.5px] text-slate-700">{d.hobbies}</p></>)}
      {certs.length > 0 && (<><ATS title="Certifications" />{certs.map((c, i) => <p key={i} className="mb-1 text-[11.5px]">- {[c.name, c.issuer].filter(v => has(v)).join(', ')}{has(c.year) ? ` (${c.year})` : ''}</p>)}</>)}
      {(has(d.phone) || has(d.email) || has(joinAddr(d.address, d.city, d.state, d.pin))) && (
        <><ATS title="Contact" />
        <p className="text-[11.5px] leading-[1.7]">
          {has(d.phone) && <>Phone: {d.phone}<br /></>}
          {has(d.email) && <>Email: {d.email}<br /></>}
          {has(joinAddr(d.address, d.city, d.state, d.pin)) && <>Address: {joinAddr(d.address, d.city, d.state, d.pin)}</>}
        </p></>
      )}
      <ATS title="Declaration" />
      <p className="mt-1 text-[11px] leading-relaxed text-slate-700">{declText}</p>
    </div>
  );
}
const ATS = ({ title }: { title: string }) => (
  <h2 className="mb-1.5 mt-5 border-b border-black pb-[3px] text-[13px] font-bold uppercase tracking-wide">{title}</h2>
);

/* ─── Dispatcher: renders strictly in selected model's layout ─── */
export function DocumentRenderer({ templateId, data }: { templateId: string; data: ResumeData }) {
  switch (templateId) {
    case 'classic-biodata': return <ClassicBioData d={data} />;
    case 'photo-cv': return <PhotoCV d={data} />;
    case 'gulf-cv': return <GulfCV d={data} />;
    case 'profile-grid': return <ProfileGridCV d={data} />;
    case 'academic-cv': return <AcademicCV d={data} />;
    case 'minimal-biodata': return <MinimalBioData d={data} />;
    case 'ats-cv': return <ATSCV d={data} />;
    default: return <ClassicBioData d={data} />;
  }
}
