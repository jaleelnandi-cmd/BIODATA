import { useEffect, useMemo, useRef, useState } from 'react';
import { X, Pencil, Download, FileText, Printer, Share2, Upload, Camera, ScanText, Check, AlertTriangle, Plus, Trash2, Save, Sparkles, FileUp, BadgeCheck, CircleAlert, Image as ImageIcon } from 'lucide-react';
import type { ResumeData, TemplateDef, FieldDef } from '../core';
import { emptyEducation, emptyExperience, getPhoto, pruneEmpty, buildCleanResume, isEmptyVal } from '../core';
import { DocumentRenderer } from './Renderers';
import { extractFilePayload, remapTextToResume, mergeParsed, remapCertificate, ocrImage, type ParseResult } from '../lib/parser';
import { exportDocx, exportPdf, printNow, shareWhatsApp } from '../lib/exporters';
import { saveDraft } from '../lib/store';


/* ═════════ PHOTO FIELD with crop/fit preview ═════════ */
export function PhotoField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [orig, setOrig] = useState<string>(value || '');
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [drag, setDrag] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef({ x: 0, y: 0 });

  useEffect(() => { if (value && value !== orig) setOrig(value); }, [value]);
  const pick = (f: File | undefined) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => { const url = String(r.result); setOrig(url); setZoom(1); setPos({ x: 0, y: 0 }); onChange(url); };
    r.readAsDataURL(f);
  };
  const apply = () => {
    if (!orig) return;
    const img = new Image();
    img.onload = () => {
      const W = 413, H = 531; // passport ratio
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
      // cover-fit then zoom + pan
      const s = Math.max(W / img.width, H / img.height) * zoom;
      const dw = img.width * s, dh = img.height * s;
      ctx.drawImage(img, (W - dw) / 2 + pos.x, (H - dh) / 2 + pos.y, dw, dh);
      onChange(c.toDataURL('image/jpeg', 0.9));
    };
    img.src = orig;
  };
  return (
    <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-3">
      <div className="flex gap-3">
        <div
          ref={ref}
          className="relative h-[132px] w-[104px] shrink-0 cursor-move overflow-hidden rounded-lg border-2 border-teal-700 bg-white shadow"
          onPointerDown={e => { setDrag(true); last.current = { x: e.clientX, y: e.clientY }; (e.target as any).setPointerCapture?.(e.pointerId); }}
          onPointerMove={e => { if (!drag) return; setPos(p => ({ x: Math.max(-60, Math.min(60, p.x + e.clientX - last.current.x)), y: Math.max(-60, Math.min(60, p.y + e.clientY - last.current.y)) })); last.current = { x: e.clientX, y: e.clientY }; }}
          onPointerUp={() => setDrag(false)}
          title="Drag to adjust • വലിച്ചുനീക്കൂ"
        >
          {orig ? <img src={orig} className="h-full w-full object-cover" style={{ transform: `scale(${zoom}) translate(${pos.x / zoom}px, ${pos.y / zoom}px)` }} alt="" />
            : <div className="flex h-full flex-col items-center justify-center gap-1 text-teal-700"><Camera size={22} /><span className="text-[10px] font-bold">3.5×4.5cm</span></div>}
          <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1.5 py-[1px] text-[9px] font-bold text-white">PASSPORT</span>
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-2.5 py-2 text-[12px] font-bold text-white hover:bg-teal-800">
            <Upload size={14} /> Upload Photo <span className="ml font-normal opacity-80">ഫോട്ടോ</span>
            <input type="file" accept="image/*" className="hidden" onChange={e => pick(e.target.files?.[0])} />
          </label>
          <div>
            <div className="flex justify-between text-[10.5px] font-bold text-teal-900"><span>Zoom / വലുപ്പം</span><span>{Math.round(zoom * 100)}%</span></div>
            <input type="range" min={1} max={2.5} step={0.05} value={zoom} onChange={e => setZoom(+e.target.value)} className="w-full accent-teal-700" />
          </div>
          <div className="flex gap-1.5">
            <button onClick={apply} className="flex-1 rounded-lg bg-amber-500 px-2 py-1.5 text-[12px] font-extrabold text-white hover:bg-amber-600">✓ Apply Crop</button>
            {value && <button onClick={() => { onChange(''); setOrig(''); }} className="rounded-lg border border-red-300 px-2 py-1.5 text-[12px] font-bold text-red-600 hover:bg-red-50"><Trash2 size={14} /></button>}
          </div>
          <p className="text-[10.5px] text-slate-500">Drag photo to fit • Zoom ചെയ്ത് മുഖം നടുക്കാക്കൂ</p>
        </div>
      </div>
    </div>
  );
}

/* ═════════ Repeatable editors (compact) ═════════ */
function EduEditor({ value, onChange }: { value: ResumeData['education']; onChange: (v: ResumeData['education']) => void }) {
  return (
    <div className="space-y-2">
      {(value.length ? value : [emptyEducation()]).map((e, i) => (
        <div key={i} className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
          <div className="mb-1.5 flex items-center justify-between"><span className="text-[11px] font-extrabold text-teal-800">#{i + 1} Qualification</span>
            <button onClick={() => onChange(value.filter((_, j) => j !== i))} className="text-red-500 hover:text-red-700"><Trash2 size={14} /></button></div>
          <input className="field-input mb-1.5" placeholder="Course — e.g. B.Com Computer Application" value={e.course} onChange={ev => { const v = [...value]; v[i] = { ...v[i], course: ev.target.value }; onChange(v); }} />
          <input className="field-input mb-1.5" placeholder="Institution — കോളേജ് / സ്കൂൾ" value={e.institution} onChange={ev => { const v = [...value]; v[i] = { ...v[i], institution: ev.target.value }; onChange(v); }} />
          <div className="grid grid-cols-3 gap-1.5">
            <input className="field-input" placeholder="Board" value={e.board} onChange={ev => { const v = [...value]; v[i] = { ...v[i], board: ev.target.value }; onChange(v); }} />
            <input className="field-input" placeholder="Year" value={e.year} onChange={ev => { const v = [...value]; v[i] = { ...v[i], year: ev.target.value }; onChange(v); }} />
            <input className="field-input" placeholder="%" value={e.percentage} onChange={ev => { const v = [...value]; v[i] = { ...v[i], percentage: ev.target.value }; onChange(v); }} />
          </div>
        </div>
      ))}
      <button onClick={() => onChange([...(value.length ? value : []), emptyEducation()])} className="flex w-full items-center justify-center gap-1 rounded-lg border-2 border-dashed border-teal-300 py-1.5 text-[12px] font-bold text-teal-700 hover:bg-teal-50"><Plus size={14} /> Add Row / വരി ചേർക്കൂ</button>
    </div>
  );
}
function ExpEditor({ value, onChange }: { value: ResumeData['experience']; onChange: (v: ResumeData['experience']) => void }) {
  return (
    <div className="space-y-2">
      {(value.length ? value : []).map((e, i) => (
        <div key={i} className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
          <div className="mb-1.5 flex items-center justify-between"><span className="text-[11px] font-extrabold text-teal-800">#{i + 1} Job</span>
            <button onClick={() => onChange(value.filter((_, j) => j !== i))} className="text-red-500 hover:text-red-700"><Trash2 size={14} /></button></div>
          <div className="grid grid-cols-2 gap-1.5">
            <input className="field-input" placeholder="Job title" value={e.title} onChange={ev => { const v = [...value]; v[i] = { ...v[i], title: ev.target.value }; onChange(v); }} />
            <input className="field-input" placeholder="Company" value={e.company} onChange={ev => { const v = [...value]; v[i] = { ...v[i], company: ev.target.value }; onChange(v); }} />
            <input className="field-input" placeholder="Location" value={e.location} onChange={ev => { const v = [...value]; v[i] = { ...v[i], location: ev.target.value }; onChange(v); }} />
            <input className="field-input" placeholder="Duration — e.g. 2021–Present" value={e.duration} onChange={ev => { const v = [...value]; v[i] = { ...v[i], duration: ev.target.value }; onChange(v); }} />
          </div>
          <textarea className="field-input mt-1.5" rows={2} placeholder="Work details — ചെയ്ത ജോലികൾ" value={e.details} onChange={ev => { const v = [...value]; v[i] = { ...v[i], details: ev.target.value }; onChange(v); }} />
        </div>
      ))}
      {!value.length && <p className="rounded-lg bg-slate-100 px-3 py-2 text-center text-[11.5px] text-slate-500">No experience added (Fresher? leave empty) — പരിചയമില്ലെങ്കിൽ ഒഴിവിടൂ</p>}
      <button onClick={() => onChange([...value, emptyExperience()])} className="flex w-full items-center justify-center gap-1 rounded-lg border-2 border-dashed border-teal-300 py-1.5 text-[12px] font-bold text-teal-700 hover:bg-teal-50"><Plus size={14} /> Add Job / ജോലി ചേർക്കൂ</button>
    </div>
  );
}
function SimpleList({ label, value, onChange, ph, cols = 1 }: { label: string; value: any[]; onChange: (v: any[]) => void; ph: string[]; cols?: number }) {
  const keys = Object.keys(value[0] || { a: '', b: '', c: '' });
  return (
    <div className="space-y-2">
      {value.map((r, i) => (
        <div key={i} className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
          <div className="mb-1 flex justify-end"><button onClick={() => onChange(value.filter((_, j) => j !== i))} className="text-red-500"><Trash2 size={14} /></button></div>
          <div className={`grid gap-1.5`} style={{ gridTemplateColumns: `repeat(${Math.min(cols, ph.length)}, 1fr)` }}>
            {ph.map((p, k) => (
              <input key={k} className={`field-input ${ph.length > cols && k === 0 ? 'col-span-full' : ''}`} placeholder={p} value={r[keys[k]] || ''} onChange={ev => { const v = [...value]; v[i] = { ...v[i], [keys[k]]: ev.target.value }; onChange(v); }} />
            ))}
          </div>
        </div>
      ))}
      <button onClick={() => { const blank: any = {}; keys.forEach(k => blank[k] = ''); if (!value.length && label === 'Projects') onChange([{ title: '', desc: '' }]); else if (!value.length && label === 'Certifications') onChange([{ name: '', issuer: '', year: '' }]); else if (!value.length) onChange([{ name: '', relation: '', phone: '', address: '' }]); else onChange([...value, blank]); }} className="flex w-full items-center justify-center gap-1 rounded-lg border-2 border-dashed border-teal-300 py-1.5 text-[12px] font-bold text-teal-700 hover:bg-teal-50"><Plus size={14} /> Add {label}</button>
    </div>
  );
}

/* ═════════ Field renderer ═════════ */
function FieldInput({ f, data, onChange, conf }: { f: FieldDef; data: ResumeData; onChange: (k: string, v: any) => void; conf?: Record<string, string> }) {
  const v: any = (data as any)[f.key];
  const c = conf?.[f.key];
  const badge = c === 'missing' ? <span className="ml-1.5 rounded bg-red-100 px-1.5 py-[1px] text-[9.5px] font-extrabold text-red-700">MISSING</span>
    : c === 'low' ? <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-[1px] text-[9.5px] font-extrabold text-amber-700">VERIFY ⚠</span>
    : c === 'med' ? <span className="ml-1.5 rounded bg-blue-100 px-1.5 py-[1px] text-[9.5px] font-extrabold text-blue-700">AUTO ✓</span> : null;
  if (f.type === 'photo') return <div><div className="field-label mb-1.5">{f.label} <span className="ml font-normal text-slate-500">{f.ml}</span></div><PhotoField value={f.key === 'photo' ? getPhoto(data) : (v || '')} onChange={nv => { onChange(f.key, nv); if (f.key === 'photo') onChange('photoDataUrl', nv); }} /></div>;
  if (f.type === 'education') return <div><div className="field-label mb-1.5">{f.label} <span className="ml font-normal text-slate-500">{f.ml}</span>{badge}</div><EduEditor value={v} onChange={nv => onChange(f.key, nv)} /></div>;
  if (f.type === 'experience') return <div><div className="field-label mb-1.5">{f.label} <span className="ml font-normal text-slate-500">{f.ml}</span>{badge}</div><ExpEditor value={v} onChange={nv => onChange(f.key, nv)} /></div>;
  if (f.type === 'projects') return <div><div className="field-label mb-1.5">{f.label} <span className="ml font-normal text-slate-500">{f.ml}</span>{badge}</div><SimpleList label="Projects" value={v?.length ? v : []} onChange={nv => onChange(f.key, nv)} ph={['Project title', 'Description']} cols={1} /></div>;
  if (f.type === 'certs') return <div><div className="field-label mb-1.5">{f.label} <span className="ml font-normal text-slate-500">{f.ml}</span>{badge}</div><SimpleList label="Certifications" value={v?.length ? v : []} onChange={nv => onChange(f.key, nv)} ph={['Certificate name', 'Issuer', 'Year']} cols={2} /></div>;
  if (f.type === 'refs') return <div><div className="field-label mb-1.5">{f.label} <span className="ml font-normal text-slate-500">{f.ml}</span>{badge}</div><SimpleList label="References" value={v?.length ? v : []} onChange={nv => onChange(f.key, nv)} ph={['Name', 'Relation / Post', 'Phone', 'Address']} cols={2} /></div>;
  return (
    <div className={f.half ? '' : 'col-span-full'}>
      <label className="field-label">{f.label} <span className="ml font-normal text-slate-500">/ {f.ml}</span>{badge}</label>
      {f.type === 'textarea'
        ? <textarea className="field-input mt-1" rows={f.rows || 3} placeholder={f.placeholder} value={v || ''} onChange={e => onChange(f.key, e.target.value)} />
        : f.type === 'select'
          ? <select className="field-input mt-1" value={v || ''} onChange={e => onChange(f.key, e.target.value)}><option value="">Select…</option>{f.options?.map(o => <option key={o} value={o}>{o}</option>)}</select>
          : <input className="field-input mt-1" type={f.type === 'date' ? 'date' : 'text'} placeholder={f.placeholder} value={v || ''} onChange={e => onChange(f.key, e.target.value)} />}
    </div>
  );
}

/* ═════════ COMPACT POPUP/DRAWER EDITOR — mapped fields + Add-missing ═════════ */
function isFieldFilled(f: FieldDef, data: ResumeData): boolean {
  const v: any = f.key === 'photo' ? getPhoto(data) : (data as any)[f.key];
  if (Array.isArray(v)) return v.some(r => r && typeof r === 'object' ? Object.values(r).some(c => !isEmptyVal(c)) : !isEmptyVal(r));
  return !isEmptyVal(v);
}

export function EditorDrawer({ open, template, data, onChange, onClose, confidence, reviewMode, onExitReview }: {
  open: boolean; template: TemplateDef; data: ResumeData; onChange: (d: ResumeData) => void;
  onClose: () => void; confidence?: Record<string, string>; reviewMode?: boolean; onExitReview?: () => void;
}) {
  const [tab, setTab] = useState(0);
  const [showMissing, setShowMissing] = useState(false);
  useEffect(() => { if (open) { setTab(0); setShowMissing(false); } }, [open, template.id]);
  useEffect(() => { setShowMissing(false); }, [tab]);
  const set = (k: string, v: any) => onChange({ ...data, [k]: v });
  /** Confirm prunes blanks so empty optionals are excluded completely. */
  const confirm = () => { onChange(pruneEmpty({ ...data })); onClose(); };
  const visibleSections = useMemo(() => {
    if (!reviewMode || !confidence) return template.sections;
    // review after import: show ONLY missing / uncertain fields for quick fill
    return template.sections.map(s => ({ ...s, fields: s.fields.filter(f => ['missing', 'low'].includes(confidence[f.key] || '')) })).filter(s => s.fields.length);
  }, [template, reviewMode, confidence]);
  if (!open) return null;
  const cur = visibleSections[Math.min(tab, visibleSections.length - 1)];
  const mapped = cur ? cur.fields.filter(f => isFieldFilled(f, data)) : [];
  const empty = cur ? cur.fields.filter(f => !isFieldFilled(f, data)) : [];
  // Fresh blank form (nothing mapped yet): show everything directly, no collapse.
  const useCollapse = !reviewMode && mapped.length > 0 && empty.length > 0;
  const shownPrimary = reviewMode || !useCollapse ? (cur?.fields || []) : mapped;
  return (
    <div className="fixed inset-0 z-[70] flex justify-end">
      <div className="backdrop absolute inset-0" onClick={onClose} />
      <div className="anim-slideL relative flex h-full w-full max-w-[430px] flex-col bg-white shadow-2xl">
        <div className="shrink-0 px-4 pb-3 pt-4" style={{ background: `linear-gradient(135deg, ${template.dark}, ${template.accent})` }}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-white/70">{reviewMode ? '⚠ Quick Review — missing only' : '✎ Compact Editor'} • {template.no}</p>
              <h3 className="text-[17px] font-extrabold text-white">{template.name}</h3>
              <p className="ml text-[11.5px] text-white/80">{template.mlName} • ഈ മോഡലിന് വേണ്ട ഫീൽഡുകൾ മാത്രം ({template.sections.reduce((n, s) => n + s.fields.length, 0)} fields)</p>
            </div>
            <button onClick={onClose} className="rounded-full bg-white/15 p-1.5 text-white hover:bg-white/30"><X size={18} /></button>
          </div>
          {reviewMode && (
            <div className="mt-2.5 flex items-center justify-between rounded-lg bg-amber-400 px-2.5 py-2 text-[11.5px] font-bold text-amber-950">
              <span>Showing ONLY missing / uncertain fields</span>
              <button onClick={onExitReview} className="rounded bg-amber-950 px-2 py-1 text-[10.5px] text-white">Show all</button>
            </div>
          )}
          <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
            {visibleSections.map((s, i) => (
              <button key={s.id} onClick={() => setTab(i)} className={`shrink-0 rounded-full px-3 py-1.5 text-[11.5px] font-bold transition ${i === tab ? 'bg-white text-slate-900 shadow' : 'bg-white/15 text-white hover:bg-white/25'}`}>{s.title}</button>
            ))}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          {cur ? (
            <div className="anim-fadeUp">
              <p className="mb-3 text-[12px] font-bold text-slate-500">{cur.title} <span className="ml font-normal">/ {cur.ml}</span>
                {useCollapse && <span className="ml-2 rounded-full bg-green-100 px-2 py-[2px] text-[10px] font-extrabold text-green-700">{mapped.length} mapped ✓</span>}
              </p>
              <div className="grid grid-cols-2 gap-3">
                {shownPrimary.map(f => <FieldInput key={f.key} f={f} data={data} onChange={set} conf={confidence} />)}
              </div>
              {useCollapse && (
                <div className="mt-3">
                  <button onClick={() => setShowMissing(s => !s)} className="flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-amber-400 bg-amber-50 px-3 py-2.5 text-[12.5px] font-extrabold text-amber-800 hover:bg-amber-100">
                    <Plus size={15} /> {showMissing ? 'Hide empty fields' : `Add missing field (${empty.length})`} <span className="ml text-[11px] font-normal opacity-80">വിട്ടുപോയത് ചേർക്കൂ</span>
                    <span className={`transition ${showMissing ? 'rotate-180' : ''}`}>▾</span>
                  </button>
                  {showMissing && (
                    <div className="anim-fadeUp mt-3 grid grid-cols-2 gap-3 rounded-xl border border-amber-200 bg-amber-50/40 p-2.5">
                      {empty.map(f => <FieldInput key={f.key} f={f} data={data} onChange={set} conf={confidence} />)}
                    </div>
                  )}
                  <p className="mt-2 text-center text-[10.5px] text-slate-400">Left blank on Done / Generate → excluded from the document completely.</p>
                </div>
              )}
            </div>
          ) : <p className="rounded-xl bg-green-50 p-4 text-center text-[13px] font-bold text-green-700">✓ All fields mapped! Nothing missing.</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3">
          <button disabled={tab <= 0} onClick={() => setTab(t => t - 1)} className="rounded-lg border border-slate-300 px-3 py-2 text-[12.5px] font-bold text-slate-600 disabled:opacity-40">← Back</button>
          <div className="flex-1 text-center text-[11px] font-bold text-slate-400">{tab + 1} / {visibleSections.length}</div>
          {tab < visibleSections.length - 1
            ? <button onClick={() => setTab(t => t + 1)} className="rounded-lg bg-teal-700 px-4 py-2 text-[12.5px] font-bold text-white hover:bg-teal-800">Next →</button>
            : <button onClick={confirm} className="rounded-lg bg-green-600 px-4 py-2 text-[12.5px] font-bold text-white hover:bg-green-700">✓ Done</button>}
        </div>
      </div>
    </div>
  );
}

/* ═════════ IMPORT OLD CV + CERT/ID OCR PANEL ═════════ */
export function ImportPanel({ open, onClose, template, data, onMapped }: {
  open: boolean; onClose: () => void; template: TemplateDef; data: ResumeData; onMapped: (merged: ResumeData, result: ParseResult) => void;
}) {
  const [busy, setBusy] = useState(''); const [result, setResult] = useState<ParseResult | null>(null); const [tab, setTab] = useState<'cv' | 'cert'>('cv');
  const [certPreview, setCertPreview] = useState('');
  const [cvPhoto, setCvPhoto] = useState('');
  if (!open) return null;
  const handleCV = async (f: File | undefined) => {
    if (!f) return; setBusy('Reading file…'); setResult(null); setCvPhoto('');
    try {
      const { text, photo } = await extractFilePayload(f, setBusy);
      setBusy('Re-mapping into ' + template.name + '…');
      await new Promise(r => setTimeout(r, 250));
      const r = remapTextToResume(text);
      // CLEAN import: only extracted values survive — previous state is replaced, not merged.
      if (photo) {
        r.photo = photo;
        (r.data as any).photo = photo;
        (r.data as any).photoDataUrl = photo;
        r.confidence.photo = 'high';
        if (!r.found.includes('Photo')) r.found.unshift('Photo');
        r.suggestions.unshift('Embedded photo found in file — mapped to passport photo ✓');
        setCvPhoto(photo);
      }
      setResult(r);
    } catch (e: any) { setResult({ data: {}, confidence: {}, rawText: '', found: [], missing: ['All'], suggestions: ['Could not read this file: ' + (e?.message || 'error') + '. Try PDF/TXT or a clearer photo.'] }); }
    finally { setBusy(''); }
  };
  const handleCert = async (f: File | undefined) => {
    if (!f) return; setBusy('OCR scanning certificate / ID…');
    try {
      setCertPreview(URL.createObjectURL(f));
      let text = '';
      if (f.type.startsWith('image/')) text = await ocrImage(f, setBusy);
      else text = (await extractFilePayload(f, setBusy)).text;
      const mapped = remapCertificate(text);
      const keys = Object.keys(mapped);
      setResult({ data: mapped, confidence: Object.fromEntries(keys.map(k => [k, 'med'])), rawText: text.slice(0, 2000), found: keys, missing: [], suggestions: keys.length ? [`Extracted ${keys.length} item(s) from certificate — tap Apply.`] : ['No matching fields found in this document.'] });
    } catch (e: any) { setResult({ data: {}, confidence: {}, rawText: '', found: [], missing: [], suggestions: ['OCR failed: ' + (e?.message || 'error')] }); }
    finally { setBusy(''); }
  };
  /** Old-CV import REPLACES state with only extracted fields (no stale demo data). */
  const applyCV = () => { if (!result) return; onMapped(buildCleanResume(result.data, result.photo), result); onClose(); };
  /** Certificate/ID is supplementary — fills matching fields into current data. */
  const applyCert = () => { if (!result) return; onMapped(pruneEmpty(mergeParsed(data, result.data)), result); onClose(); };
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="backdrop absolute inset-0" onClick={onClose} />
      <div className="anim-pop relative max-h-[92vh] w-full max-w-[560px] overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between gap-2 bg-gradient-to-r from-teal-900 to-teal-700 px-5 py-4 text-white">
          <div><h3 className="text-[16px] font-extrabold">Import & Re-Map <span className="ml text-[12px] font-normal opacity-80">പഴയ CV മാറ്റൂ</span></h3>
            <p className="text-[11.5px] opacity-80">Target: <b>{template.name}</b> • PDF / DOCX / TXT / Photo</p></div>
          <button onClick={onClose} className="rounded-full bg-white/15 p-1.5 hover:bg-white/30"><X size={18} /></button>
        </div>
        <div className="p-5">
          <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1.5">
            <button onClick={() => { setTab('cv'); setResult(null); setCvPhoto(''); setCertPreview(''); }} className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-[13px] font-extrabold ${tab === 'cv' ? 'bg-white text-teal-800 shadow' : 'text-slate-500'}`}><FileUp size={16} /> Old CV / Resume</button>
            <button onClick={() => { setTab('cert'); setResult(null); setCvPhoto(''); setCertPreview(''); }} className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-[13px] font-extrabold ${tab === 'cert' ? 'bg-white text-teal-800 shadow' : 'text-slate-500'}`}><ScanText size={16} /> Certificate / ID</button>
          </div>
          {!busy && !result && (
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-[2.5px] border-dashed border-teal-300 bg-teal-50/50 px-4 py-10 text-center transition hover:border-teal-500 hover:bg-teal-50">
              {tab === 'cv' ? <FileText size={34} className="text-teal-600" /> : <ImageIcon size={34} className="text-teal-600" />}
              <p className="text-[14px] font-extrabold text-teal-900">{tab === 'cv' ? 'Drop old CV here or tap to browse' : 'Drop certificate / ID here or tap to browse'}</p>
              <p className="ml text-[12px] text-slate-500">{tab === 'cv' ? 'PDF, Word, Text അല്ലെങ്കിൽ ഫോട്ടോ അപ്‌ലോഡ് ചെയ്യൂ' : 'സർട്ടിഫിക്കറ്റ് / ആധാർ / ID ഫോട്ടോ — വിവരങ്ങൾ OCR വായിക്കും'}</p>
              <span className="mt-1 rounded-full bg-teal-700 px-4 py-1.5 text-[12px] font-bold text-white">Choose File</span>
              <input type="file" className="hidden" accept={tab === 'cv' ? '.pdf,.docx,.doc,.txt,.rtf,.png,.jpg,.jpeg,.webp' : 'image/*,.pdf'} onChange={e => { (tab === 'cv' ? handleCV : handleCert)(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
          )}
          {busy && (
            <div className="rounded-2xl bg-slate-900 px-5 py-10 text-center text-white">
              <div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-[3px] border-teal-400 border-t-transparent" />
              <p className="text-[14px] font-bold">{busy}</p>
              <p className="ml mt-1 text-[12px] text-slate-400">കുറച്ച് സമയം കാത്തിരിക്കൂ… AI വായിച്ചുകൊണ്ടിരിക്കുന്നു</p>
            </div>
          )}
          {result && !busy && (
            <div className="anim-fadeUp space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-green-50 p-3"><p className="flex items-center gap-1 text-[12px] font-extrabold text-green-800"><BadgeCheck size={15} /> Found ({result.found.length})</p>
                  <div className="mt-1.5 flex flex-wrap gap-1">{result.found.slice(0, 12).map(f => <span key={f} className="rounded-full bg-green-600 px-2 py-[2px] text-[10px] font-bold text-white">{f}</span>)}{!result.found.length && <span className="text-[11px] text-slate-500">—</span>}</div></div>
                <div className="rounded-xl bg-red-50 p-3"><p className="flex items-center gap-1 text-[12px] font-extrabold text-red-800"><CircleAlert size={15} /> Missing ({result.missing.length})</p>
                  <div className="mt-1.5 flex flex-wrap gap-1">{result.missing.slice(0, 10).map(f => <span key={f} className="rounded-full bg-red-100 px-2 py-[2px] text-[10px] font-bold text-red-700">{f}</span>)}{!result.missing.length && <span className="text-[11px] text-slate-500">—</span>}</div></div>
              </div>
              {certPreview && tab === 'cert' && <img src={certPreview} className="max-h-36 w-full rounded-xl border object-contain" alt="" />}
              {cvPhoto && tab === 'cv' && (
                <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-2.5">
                  <img src={cvPhoto} className="h-16 w-[52px] rounded-lg border-2 border-green-600 object-cover" alt="Extracted" />
                  <p className="text-[12px] font-bold text-green-800">📷 Photo found in file ✓<br /><span className="font-normal text-green-700">Will appear in preview, print, PDF & Word.</span></p>
                </div>
              )}
              <div className="rounded-xl bg-amber-50 p-3">{result.suggestions.map((s, i) => <p key={i} className="flex items-start gap-1.5 text-[12px] font-semibold text-amber-900"><Sparkles size={14} className="mt-[2px] shrink-0" />{s}</p>)}</div>
              {result.rawText && <details className="rounded-xl border border-slate-200"><summary className="cursor-pointer px-3 py-2 text-[11.5px] font-bold text-slate-500">View extracted text</summary><pre className="max-h-40 overflow-auto whitespace-pre-wrap p-3 text-[10.5px] text-slate-600">{result.rawText.slice(0, 2500)}</pre></details>}
              <div className="flex gap-2">
                <button onClick={() => { setResult(null); setCvPhoto(''); setCertPreview(''); }} className="flex-1 rounded-xl border border-slate-300 py-2.5 text-[13px] font-bold text-slate-600">↺ Try another file</button>
                {tab === 'cv'
                  ? <button onClick={applyCV} disabled={!result.found.length} className="flex-[2] rounded-xl bg-teal-700 py-2.5 text-[13px] font-extrabold text-white hover:bg-teal-800 disabled:opacity-40">✓ Apply to {template.name} → Review missing</button>
                  : <button onClick={applyCert} disabled={!result.found.length} className="flex-[2] rounded-xl bg-teal-700 py-2.5 text-[13px] font-extrabold text-white hover:bg-teal-800 disabled:opacity-40">✓ Fill matching fields</button>}
              </div>
              {tab === 'cv' && <p className="text-center text-[11px] text-slate-400">Clean import — replaces current data with only extracted values.</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ═════════ ENLARGED MODAL PREVIEW ═════════ */
export function TemplateModal({ template, data, onClose, onEdit, onImport, onDataSaved, onGenerate }: {
  template: TemplateDef; data: ResumeData; onClose: () => void; onEdit: () => void; onImport: () => void; onDataSaved: () => void; onGenerate: () => void;
}) {
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState('');
  const [draftName, setDraftName] = useState('');
  const [showDraft, setShowDraft] = useState(false);
  const [showWA, setShowWA] = useState(false);
  const flash = (s: string) => { setMsg(s); setTimeout(() => setMsg(''), 3200); };
  const renderId = (template as any).custom ? (template as any).baseId || 'classic-biodata' : template.id;

  const doPDF = async () => {
    setBusy('pdf');
    try { await exportPdf('modal-doc', `${(data.fullName || 'resume').replace(/\s+/g, '_')}_${template.id}.pdf`, () => {}); flash('✓ PDF downloaded'); }
    catch { flash('Opening print → choose “Save as PDF”'); printNow(); }
    setBusy('');
  };
  const doDocx = async () => {
    setBusy('docx');
    try { await exportDocx(data, renderId, template.name); flash('✓ Word (.docx) downloaded — editable in MS Word'); }
    catch { flash('Word export failed'); }
    setBusy('');
  };
  const doWA = async () => {
    setBusy('wa');
    try {
      const r = await shareWhatsApp(data, template.name);
      if (r.mode === 'wa-link') setShowWA(true); else flash('✓ Share sheet opened');
    } catch { setShowWA(true); }
    setBusy('');
  };
  const doSave = async () => {
    const name = draftName.trim() || `${data.fullName || 'Untitled'} — ${template.name}`;
    await saveDraft({ id: 'd' + Date.now(), name, templateId: template.id, data: pruneEmpty({ ...data }), updatedAt: Date.now() });
    setShowDraft(false); setDraftName(''); onDataSaved(); flash('✓ Draft saved locally');
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-2 sm:p-4">
      <div className="backdrop absolute inset-0" onClick={onClose} />
      <div className="anim-pop relative flex max-h-[96vh] w-full max-w-[980px] flex-col overflow-hidden rounded-2xl bg-slate-100 shadow-2xl">
        {/* header */}
        <div className="flex shrink-0 flex-wrap items-center gap-2 px-4 py-3 text-white" style={{ background: `linear-gradient(120deg, ${template.dark}, ${template.accent})` }}>
          <div className="mr-auto min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] opacity-70">Model {template.no} • Enlarged Preview</p>
            <h3 className="truncate text-[16px] font-extrabold sm:text-[18px]">{template.name} <span className="ml text-[12px] font-normal opacity-80">{template.mlName}</span></h3>
          </div>
          <button onClick={onImport} className="flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-2 text-[12.5px] font-bold hover:bg-white/25"><Upload size={15} /><span className="hidden sm:inline">Import Old CV</span><span className="sm:hidden">Import</span></button>
          <button onClick={onEdit} className="flex items-center gap-1.5 rounded-lg bg-amber-400 px-4 py-2 text-[13px] font-extrabold text-amber-950 shadow hover:bg-amber-300"><Pencil size={15} /> Edit / തിരുത്തുക</button>
          <button onClick={onClose} className="rounded-full bg-white/15 p-2 hover:bg-white/30"><X size={18} /></button>
        </div>
        {msg && <div className="z-10 flex shrink-0 items-center justify-center gap-1.5 bg-green-600 px-3 py-1.5 text-[12.5px] font-bold text-white"><Check size={15} />{msg}</div>}
        {/* preview scroll */}
        <div className="dot-grid flex-1 overflow-y-auto p-3 sm:p-5">
          <div className="mx-auto max-w-[760px]">
            <div id="modal-doc" className="overflow-hidden rounded-lg border border-slate-300 bg-white shadow-xl">
              <DocumentRenderer templateId={renderId} data={data} />
            </div>
            <p className="mt-2 text-center text-[11px] font-semibold text-slate-400">Strict {template.name} layout • {template.pages} • Final output prints exactly like this</p>
          </div>
        </div>
        {/* action bar */}
        <div className="shrink-0 border-t border-slate-200 bg-white px-3 py-3">
          <div className="mx-auto flex max-w-[760px] flex-wrap items-center justify-center gap-2">
            <ActBtn icon={<FileText size={16} />} label="PDF" sub="ഡൗൺലോഡ്" busy={busy === 'pdf'} onClick={doPDF} cls="bg-red-600 hover:bg-red-700" />
            <ActBtn icon={<Download size={16} />} label="Word" sub=".docx" busy={busy === 'docx'} onClick={doDocx} cls="bg-blue-700 hover:bg-blue-800" />
            <ActBtn icon={<Printer size={16} />} label="Print" sub="A4" busy={false} onClick={printNow} cls="bg-slate-800 hover:bg-slate-900" />
            <ActBtn icon={<Share2 size={16} />} label="WhatsApp" sub="ഷെയർ" busy={busy === 'wa'} onClick={doWA} cls="bg-[#25D366] hover:bg-[#1eb857]" />
            <ActBtn icon={<Save size={16} />} label="Save Draft" sub="സേവ്" busy={false} onClick={() => setShowDraft(true)} cls="bg-teal-700 hover:bg-teal-800" />
            <button onClick={onGenerate} className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-[13.5px] font-extrabold text-white shadow-lg shadow-orange-200 hover:brightness-105"><BadgeCheck size={17} /> Generate Final</button>
          </div>
        </div>
        {showDraft && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/40 p-4">
            <div className="anim-pop w-full max-w-[360px] rounded-2xl bg-white p-5 shadow-2xl">
              <h4 className="text-[15px] font-extrabold">Save Draft <span className="ml text-[12px] font-normal text-slate-500">ഡ്രാഫ്റ്റ് സേവ് ചെയ്യൂ</span></h4>
              <input autoFocus className="field-input mt-3" placeholder="Customer name — e.g. Anoop Kumar" value={draftName} onChange={e => setDraftName(e.target.value)} />
              <div className="mt-3 flex gap-2"><button onClick={() => setShowDraft(false)} className="flex-1 rounded-lg border py-2 text-[13px] font-bold text-slate-500">Cancel</button>
                <button onClick={doSave} className="flex-1 rounded-lg bg-teal-700 py-2 text-[13px] font-bold text-white">Save</button></div>
            </div>
          </div>
        )}
        {showWA && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/40 p-4">
            <div className="anim-pop w-full max-w-[400px] rounded-2xl bg-white p-5 shadow-2xl">
              <h4 className="flex items-center gap-2 text-[15px] font-extrabold text-[#128C7E]"><Share2 size={18} /> WhatsApp Share</h4>
              <ol className="mt-3 space-y-2 text-[12.5px] text-slate-600">
                <li><b>1.</b> WhatsApp opened with a pre-filled message ✓</li>
                <li><b>2.</b> Tap <b>📎 Attach → Document</b> in chat</li>
                <li><b>3.</b> Select the downloaded <b>PDF / Word</b> file</li>
                <li><b>4.</b> Press Send — done! 🎉</li>
              </ol>
              <p className="ml mt-2 rounded-lg bg-green-50 p-2 text-[11.5px] text-green-800">ബ്രൗസർ നേരിട്ട് ഫയൽ അയക്കാൻ അനുവദിക്കാത്തതിനാൽ PDF ഡൗൺലോഡ് ചെയ്ത് ചാറ്റിൽ attach ചെയ്യൂ.</p>
              <button onClick={() => setShowWA(false)} className="mt-3 w-full rounded-lg bg-[#25D366] py-2 text-[13px] font-extrabold text-white">Got it ✓</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ActBtn({ icon, label, sub, onClick, cls, busy }: any) {
  return (
    <button onClick={onClick} disabled={busy} className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-white shadow transition ${cls} disabled:opacity-60`}>
      {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : icon}
      <span className="text-left leading-none"><span className="block text-[12.5px] font-extrabold">{label}</span><span className="ml block text-[10px] opacity-80">{sub}</span></span>
    </button>
  );
}

/* toast */
export function Toast({ msg }: { msg: string }) {
  if (!msg) return null;
  return <div className="anim-pop fixed bottom-5 left-1/2 z-[100] flex -translate-x-1/2 items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-[13px] font-bold text-white shadow-2xl"><Check size={15} className="text-green-400" />{msg}</div>;
}
export { AlertTriangle };
