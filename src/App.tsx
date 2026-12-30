import { checkDemoAccess } from "./lib/demoGate";
import { useEffect, useMemo, useState } from 'react';
import { LayoutGrid, Eye, Pencil, Upload, FileText, Download, Printer, Share2, FolderOpen, Plus, RotateCcw, Sparkles, Check, X, Trash2, ChevronRight, Languages, Zap, ShieldCheck, Smartphone } from 'lucide-react';
import { TEMPLATES, getTemplate, defaultData, blankResume, remapForTemplate, pruneEmpty, type ResumeData, type TemplateDef } from './core';
import { blankForTemplate } from './lib/parser';
import { Mini } from './components/Thumbnails';
import { DocumentRenderer } from './components/Renderers';
import { EditorDrawer, ImportPanel, TemplateModal, Toast } from './components/Studio';
import { exportDocx, exportPdf, printNow, shareWhatsApp } from './lib/exporters';
import { autosaveCurrent, loadCurrent, listDrafts, deleteDraft, saveDraft, listCustomTemplates, saveCustomTemplate, deleteCustomTemplate, type Draft } from './lib/store';
import type { ParseResult } from './lib/parser';

export default function App() {
  const [demoState, setDemoState] = useState<"checking" | "allowed" | "expired">("checking");
  useEffect(() => {
    let active = true;
    checkDemoAccess().then((res) => {
      if (!active) return;
      setDemoState(res.allowed ? "allowed" : "expired");
    });
    return () => {
      active = false;
    };
  }, []);

  if (demoState === "checking") {
    return (
      <main className="min-h-screen flex items-center justify-center bg-neutral-950 text-neutral-100 p-6">
        <p className="text-sm text-neutral-300">Checking demo access...</p>
      </main>
    );
  }

  if (demoState === "expired") {
    return (
      <main className="min-h-screen flex items-center justify-center bg-neutral-950 text-neutral-100 p-6 text-center">
        <div className="max-w-md space-y-3 border border-amber-500/30 rounded-2xl p-6 bg-neutral-900">
          <h1 className="text-xl font-semibold text-amber-400">Demo Access Expired</h1>
          <p className="text-sm text-neutral-300">
            ഈ ട്രയൽ ലിങ്കിന്റെ കാലാവധി അവസാനിച്ചു. പുതിയ ആക്സസ്സിനായി STARTECH-നെ ബന്ധപ്പെടുക.
          </p>
        </div>
      </main>
    );
  }

  const [templateId, setTemplateId] = useState('classic-biodata');
  const [data, setData] = useState<ResumeData>(() => defaultData());
  const [modalOpen, setModalOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [view, setView] = useState<'gallery' | 'final'>('gallery');
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [showDrafts, setShowDrafts] = useState(false);
  const [customs, setCustoms] = useState<any[]>([]);
  const [showCustom, setShowCustom] = useState(false);
  const [confidence, setConfidence] = useState<Record<string, string> | undefined>(undefined);
  const [reviewMode, setReviewMode] = useState(false);
  const [toast, setToast] = useState('');
  const [busy, setBusy] = useState('');
  const [filter, setFilter] = useState('');

  const template: TemplateDef = useMemo(() => {
    const c = customs.find(c => c.id === templateId);
    if (c) return c as TemplateDef;
    return getTemplate(templateId);
  }, [templateId, customs]);

  const say = (s: string) => { setToast(s); setTimeout(() => setToast(''), 2800); };

  // load persisted — merge over BLANK (never demo) so no stale sample values return
  useEffect(() => {
    const { data: d, templateId: t } = loadCurrent();
    if (d) setData(remapForTemplate({ ...blankResume(), ...pruneEmpty(d as ResumeData) } as ResumeData, t || 'classic-biodata'));
    if (t) setTemplateId(t);
    listDrafts().then(setDrafts);
    listCustomTemplates().then(setCustoms);
  }, []);
  // autosave
  useEffect(() => {
    const h = setTimeout(() => autosaveCurrent(data, templateId), 600);
    return () => clearTimeout(h);
  }, [data, templateId]);

  /** Switch template + re-map parsed object into its schema without dropping fields. */
  const switchTemplate = (id: string) => {
    setTemplateId(id);
    setData(prev => remapForTemplate(prev, id));
  };
  const openPreview = (id: string) => { switchTemplate(id); setView('gallery'); setModalOpen(true); };
  const allTemplates = [...TEMPLATES, ...customs];
  const filtered = allTemplates.filter(t => !filter || t.name.toLowerCase().includes(filter.toLowerCase()) || t.bestFor?.some((b: string) => b.toLowerCase().includes(filter.toLowerCase())));

  const onMapped = (merged: ResumeData, result: ParseResult) => {
    setData(remapForTemplate(pruneEmpty(merged), templateId));
    const conf: Record<string, string> = {};
    for (const [k, v] of Object.entries(result.confidence)) conf[k] = v;
    // mark template fields not found as missing
    template.sections.forEach(s => s.fields.forEach(f => { if (!conf[f.key]) conf[f.key] = 'missing'; }));
    setConfidence(conf);
    setReviewMode(true);
    setModalOpen(false);
    setTimeout(() => setEditorOpen(true), 250);
    say(`✓ Re-mapped ${result.found.length} groups into ${template.name}`);
  };

  const doExport = async (kind: 'pdf' | 'docx' | 'print' | 'wa') => {
    const clean = pruneEmpty({ ...data });
    if (kind === 'print') return printNow();
    setBusy(kind);
    try {
      if (kind === 'pdf') { try { await exportPdf(view === 'final' ? 'final-doc' : 'modal-doc', `${(clean.fullName || 'resume').replace(/\s+/g, '_')}_${template.id}.pdf`); say('✓ PDF downloaded'); } catch { say('Opening print → choose “Save as PDF”'); printNow(); } }
      if (kind === 'docx') { await exportDocx(clean, (template as any).custom ? (template as any).baseId : template.id, template.name); say('✓ Word file downloaded — editable in MS Word'); }
      if (kind === 'wa') { const r = await shareWhatsApp(data, template.name); say(r.mode === 'wa-link' ? 'WhatsApp opened — attach PDF in chat 📎' : '✓ Share sheet opened'); }
    } catch { say('Export failed — try Print → Save as PDF'); }
    setBusy('');
  };

  const resetSample = () => { setData(defaultData()); setConfidence(undefined); setReviewMode(false); say('Sample data loaded'); };
  const resetBlank = () => { setData(blankForTemplate()); setConfidence(undefined); setReviewMode(false); say('Fresh blank form ready'); };

  return (
    <div className="min-h-screen">
      {/* ═══ HEADER ═══ */}
      <header className="no-print sticky top-0 z-50 border-b border-teal-900/20 bg-gradient-to-r from-teal-950 via-teal-900 to-teal-800 text-white shadow-lg">
        <div className="mx-auto flex max-w-7xl items-center gap-2.5 px-3 py-2.5 sm:px-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-teal-950 shadow"><FileText size={22} strokeWidth={2.5} /></div>
          <div className="mr-auto min-w-0">
            <h1 className="truncate text-[15px] font-extrabold leading-tight sm:text-[17px]">Bio-Data & Resume Generator <span className="ml hidden font-normal text-teal-200 sm:inline">സർവീസ് സെന്റർ PWA</span></h1>
            <p className="hidden text-[11px] text-teal-200/90 sm:block">7 distinct models • Old CV re-mapping • OCR • PDF + Word • Print • WhatsApp</p>
          </div>
          <span className="hidden items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10.5px] font-bold md:flex"><Languages size={13} /> EN + മലയാളം</span>
          <button onClick={() => setShowDrafts(true)} className="relative flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-[12.5px] font-bold hover:bg-white/20">
            <FolderOpen size={16} /><span className="hidden sm:inline">Drafts</span>
            {!!drafts.length && <span className="absolute -right-1.5 -top-1.5 rounded-full bg-amber-400 px-1.5 text-[10px] font-extrabold text-teal-950">{drafts.length}</span>}
          </button>
          <button onClick={() => { setView('final'); window.scrollTo(0, 0); }} className="hidden items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 text-[12.5px] font-extrabold text-teal-950 hover:bg-amber-300 sm:flex"><Eye size={16} /> Final Doc</button>
        </div>
      </header>

      {/* ═══ HERO ═══ */}
      <div className="no-print border-b border-teal-100 bg-gradient-to-b from-teal-50 to-[#eef2f1]">
        <div className="mx-auto max-w-7xl px-3 py-5 sm:px-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.2em] text-teal-700"><Sparkles size={13} /> Akshaya / Service Center Edition</p>
              <h2 className="mt-1 text-[22px] font-extrabold tracking-tight text-slate-900 sm:text-[28px]">Choose a Model <span className="ml font-bold text-teal-700">/ മോഡൽ തിരഞ്ഞെടുക്കൂ</span></h2>
              <p className="mt-0.5 text-[12.5px] text-slate-500 sm:text-[13.5px]">7 distinct, non-duplicate templates • Tap a card to preview — full form never loads on start • <span className="ml">കാർഡിൽ ക്ലിക്ക് ചെയ്താൽ preview കാണാം</span></p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setImportOpen(true)} className="flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2.5 text-[12.5px] font-extrabold text-white shadow-lg shadow-teal-200 hover:bg-teal-800"><Upload size={16} /> Import Old CV <span className="ml font-normal opacity-80">പഴയത്</span></button>
              <button onClick={resetBlank} className="flex items-center gap-1.5 rounded-xl border-2 border-teal-700 bg-white px-3.5 py-2 text-[12.5px] font-extrabold text-teal-800 hover:bg-teal-50"><Plus size={16} /> New Blank</button>
              <button onClick={resetSample} title="Load sample" className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-[12.5px] font-bold text-slate-600 hover:bg-slate-50"><RotateCcw size={15} /> Sample</button>
            </div>
          </div>
          {/* trust strip */}
          <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[['Zap', '2-min quick fill', 'വേഗത്തിൽ പൂരിപ്പിക്കാം', 'text-amber-600 bg-amber-50'], ['ShieldCheck', 'Auto-saved drafts', 'സേവ് നഷ്ടപ്പെടില്ല', 'text-green-700 bg-green-50'], ['FileText', 'PDF + editable Word', 'വേഡിലും തിരുത്താം', 'text-blue-700 bg-blue-50'], ['Smartphone', 'PWA • works offline-ish', 'ഫോണിൽ ഇൻസ്റ്റാൾ ചെയ്യാം', 'text-violet-700 bg-violet-50']].map(([I, a, b, c]) => (
              <div key={a} className="flex items-center gap-2.5 rounded-xl border border-white bg-white/70 px-3 py-2 shadow-sm">
                <span className={`rounded-lg p-1.5 ${c}`}>{I === 'Zap' ? <Zap size={15} /> : I === 'ShieldCheck' ? <ShieldCheck size={15} /> : I === 'FileText' ? <FileText size={15} /> : <Smartphone size={15} />}</span>
                <span><span className="block text-[11.5px] font-extrabold text-slate-800">{a}</span><span className="ml block text-[10.5px] text-slate-500">{b}</span></span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {view === 'gallery' ? (
        <main className="no-print mx-auto max-w-7xl px-3 pb-16 pt-5 sm:px-5">
          {/* filter */}
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-widest text-slate-500"><LayoutGrid size={15} /> Template Gallery ({filtered.length})</span>
            <input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Search — e.g. gulf, nurse, ATS…" className="field-input ml-auto max-w-[240px] !py-1.5 text-[12.5px]" />
            <button onClick={() => setShowCustom(true)} className="flex items-center gap-1 rounded-lg border-2 border-dashed border-teal-400 px-3 py-1.5 text-[12px] font-extrabold text-teal-700 hover:bg-teal-50"><Plus size={14} /> Custom Template</button>
          </div>

          {/* ═══ COMPACT THUMBNAIL GRID (not full forms) ═══ */}
          <div className="stagger grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map(t => (
              <article key={t.id} onClick={() => openPreview(t.id)} className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-teal-100">
                <div className="relative h-[210px] bg-slate-100 p-3">
                  <Mini id={t.custom ? t.baseId : t.id} />
                  <span className="absolute left-5 top-5 rounded-md px-2 py-[3px] text-[10px] font-extrabold text-white shadow" style={{ background: t.accent }}>{t.badge}</span>
                  <span className="absolute right-5 top-5 rounded-md bg-slate-900/85 px-2 py-[3px] text-[10px] font-extrabold text-white">{t.no}</span>
                  <span className="absolute bottom-5 right-5 flex items-center gap-1 rounded-full bg-slate-900/85 px-2.5 py-1 text-[10.5px] font-bold text-white opacity-0 transition group-hover:opacity-100"><Eye size={12} /> Preview</span>
                </div>
                <div className="p-3.5">
                  <h3 className="text-[14.5px] font-extrabold text-slate-900">{t.name}</h3>
                  <p className="ml text-[11.5px] font-semibold" style={{ color: t.accent }}>{t.mlName} • {t.mlTag}</p>
                  <p className="mt-1 line-clamp-2 text-[11.5px] leading-snug text-slate-500">{t.desc}</p>
                  <div className="mt-2 flex flex-wrap gap-1">{(t.bestFor || []).slice(0, 3).map((b: string) => <span key={b} className="rounded-full px-2 py-[2px] text-[10px] font-bold" style={{ background: t.accentSoft, color: t.dark }}>{b}</span>)}
                    <span className="rounded-full bg-slate-100 px-2 py-[2px] text-[10px] font-bold text-slate-500">{t.pages} • {t.sections.reduce((n: number, s: any) => n + s.fields.length, 0)} fields</span></div>
                  <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                    <button onClick={e => { e.stopPropagation(); openPreview(t.id); }} className="rounded-lg border border-slate-300 py-2 text-[12px] font-extrabold text-slate-700 hover:bg-slate-50">Preview</button>
                    <button onClick={e => { e.stopPropagation(); switchTemplate(t.id); setEditorOpen(true); }} className="rounded-lg py-2 text-[12px] font-extrabold text-white" style={{ background: t.accent }}>Fill / Edit →</button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* how it works */}
          <div className="mt-8 grid gap-3 rounded-2xl border border-teal-200 bg-white p-5 sm:grid-cols-4">
            {[['1', 'Pick a model card', 'മോഡൽ തിരഞ്ഞെടുക്കൂ'], ['2', 'Preview enlarged modal', 'Preview കാണൂ'], ['3', 'Edit only relevant fields / Import old CV', 'വേണ്ട ഫീൽഡ് മാത്രം / പഴയ CV'], ['4', 'PDF + Word + Print + WhatsApp', 'ഡൗൺലോഡ് & ഷെയർ']].map(([n, a, b]) => (
              <div key={n} className="flex items-start gap-2.5"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-700 text-[13px] font-extrabold text-white">{n}</span>
                <span><span className="block text-[12.5px] font-extrabold text-slate-800">{a}</span><span className="ml block text-[11px] text-slate-500">{b}</span></span></div>
            ))}
          </div>
          <footer className="mt-6 text-center text-[11.5px] text-slate-400">Made for service centers • Drafts auto-saved on this device • <span className="ml">ഡ്രാഫ്റ്റുകൾ ഫോണിൽ തന്നെ സേവ് ആകും</span></footer>
        </main>
      ) : (
        /* ═══ FINAL DOCUMENT VIEW ═══ */
        <main className="no-print mx-auto max-w-[860px] px-3 pb-16 pt-5 sm:px-5">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <button onClick={() => setView('gallery')} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-[12.5px] font-bold text-slate-600">← Gallery / ഗാലറി</button>
            <div className="mr-auto"><h2 className="text-[17px] font-extrabold">Final Document — {template.name}</h2><p className="ml text-[11.5px] text-slate-500">അവസാന ഡോക്യുമെന്റ് • Strict {template.name} layout</p></div>
            <button onClick={() => setEditorOpen(true)} className="flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 text-[12.5px] font-extrabold text-amber-950"><Pencil size={15} /> Edit</button>
          </div>
          <div className="mb-3 flex flex-wrap justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <FBtn busy={busy === 'pdf'} onClick={() => doExport('pdf')} icon={<FileText size={16} />} t="Download PDF" c="bg-red-600" />
            <FBtn busy={busy === 'docx'} onClick={() => doExport('docx')} icon={<Download size={16} />} t="Word (.docx)" c="bg-blue-700" />
            <FBtn busy={false} onClick={() => doExport('print')} icon={<Printer size={16} />} t="Print A4" c="bg-slate-800" />
            <FBtn busy={busy === 'wa'} onClick={() => doExport('wa')} icon={<Share2 size={16} />} t="WhatsApp Share" c="bg-[#25D366]" />
          </div>
          <div id="final-doc" className="overflow-hidden rounded-xl border border-slate-300 bg-white shadow-xl"><DocumentRenderer templateId={(template as any).custom ? (template as any).baseId : template.id} data={data} /></div>
        </main>
      )}

      {/* ═══ Hidden clean print root (A4) ═══ */}
      <div id="print-root"><div className="print-doc"><DocumentRenderer templateId={(template as any).custom ? (template as any).baseId : template.id} data={data} /></div></div>

      {/* ═══ Overlays ═══ */}
      {modalOpen && <TemplateModal template={template} data={data} onClose={() => setModalOpen(false)} onEdit={() => { setReviewMode(false); setEditorOpen(true); }} onImport={() => setImportOpen(true)} onDataSaved={() => listDrafts().then(setDrafts)} onGenerate={() => { setData(prev => pruneEmpty({ ...prev })); setModalOpen(false); setView('final'); window.scrollTo(0, 0); }} />}
      <EditorDrawer open={editorOpen} template={template} data={data} onChange={setData} onClose={() => { setEditorOpen(false); setReviewMode(false); }} confidence={confidence} reviewMode={reviewMode} onExitReview={() => setReviewMode(false)} />
      <ImportPanel open={importOpen} onClose={() => { setImportOpen(false); }} template={template} data={data} onMapped={onMapped} />
      {showDrafts && <DraftsPanel drafts={drafts} onClose={() => setShowDrafts(false)} onLoad={d => { setData(remapForTemplate({ ...blankResume(), ...pruneEmpty(d.data as ResumeData) } as ResumeData, d.templateId)); setTemplateId(d.templateId); setShowDrafts(false); setConfidence(undefined); setReviewMode(false); say('✓ Draft loaded: ' + d.name); }} onDelete={async id => { await deleteDraft(id); setDrafts(await listDrafts()); }} onSaveCurrent={async () => { await saveDraft({ id: 'd' + Date.now(), name: `${data.fullName || 'Untitled'} — ${template.name}`, templateId: template.id, data: pruneEmpty({ ...data }), updatedAt: Date.now() }); setDrafts(await listDrafts()); say('✓ Current work saved'); }} />}
      {showCustom && <CustomPanel onClose={() => setShowCustom(false)} customs={customs} onSave={async c => { await saveCustomTemplate(c); setCustoms(await listCustomTemplates()); setShowCustom(false); say('✓ Custom template saved'); }} onDelete={async id => { await deleteCustomTemplate(id); setCustoms(await listCustomTemplates()); }} />}
      <Toast msg={toast} />
    </div>
  );
}

function FBtn({ icon, t, onClick, c, busy }: any) {
  return <button onClick={onClick} disabled={busy} className={`flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-extrabold text-white shadow ${c} disabled:opacity-60`}>{busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : icon}{t}</button>;
}

function DraftsPanel({ drafts, onClose, onLoad, onDelete, onSaveCurrent }: { drafts: Draft[]; onClose: () => void; onLoad: (d: Draft) => void; onDelete: (id: string) => void; onSaveCurrent: () => void }) {
  return (
    <div className="fixed inset-0 z-[75] flex justify-end">
      <div className="backdrop absolute inset-0" onClick={onClose} />
      <div className="anim-slideL relative flex h-full w-full max-w-[400px] flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-teal-900 px-4 py-4 text-white">
          <div><h3 className="text-[16px] font-extrabold">Saved Drafts <span className="ml text-[12px] font-normal opacity-75">സേവ് ചെയ്തവ</span></h3><p className="text-[11.5px] opacity-75">Stored on this device (IndexedDB) • {drafts.length} drafts</p></div>
          <button onClick={onClose} className="rounded-full bg-white/15 p-1.5"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-3.5">
          <button onClick={onSaveCurrent} className="mb-3 flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-teal-400 py-2.5 text-[13px] font-extrabold text-teal-700 hover:bg-teal-50"><Plus size={16} /> Save current work as draft</button>
          {!drafts.length && <p className="rounded-xl bg-slate-100 p-5 text-center text-[12.5px] text-slate-500">No drafts yet.<br /><span className="ml">ഇതുവരെ ഒന്നും സേവ് ചെയ്തിട്ടില്ല.</span></p>}
          <div className="space-y-2">{drafts.map(d => (
            <div key={d.id} className="rounded-xl border border-slate-200 p-3">
              <p className="truncate text-[13.5px] font-extrabold">{d.name}</p>
              <p className="text-[11px] text-slate-500">{getTemplate(d.templateId)?.name || d.templateId} • {new Date(d.updatedAt).toLocaleString()}</p>
              <div className="mt-2 flex gap-1.5">
                <button onClick={() => onLoad(d)} className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-teal-700 py-1.5 text-[12px] font-bold text-white"><ChevronRight size={14} /> Open</button>
                <button onClick={() => onDelete(d.id)} className="rounded-lg border border-red-200 px-2.5 py-1.5 text-red-600"><Trash2 size={14} /></button>
              </div>
            </div>))}</div>
        </div>
      </div>
    </div>
  );
}

function CustomPanel({ onClose, customs, onSave, onDelete }: { onClose: () => void; customs: any[]; onSave: (c: any) => void; onDelete: (id: string) => void }) {
  const [name, setName] = useState('');
  const [baseId, setBaseId] = useState('classic-biodata');
  const [accent, setAccent] = useState('#0f766e');
  const base = getTemplate(baseId);
  return (
    <div className="fixed inset-0 z-[78] flex items-center justify-center p-4">
      <div className="backdrop absolute inset-0" onClick={onClose} />
      <div className="anim-pop relative max-h-[90vh] w-full max-w-[440px] overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-center justify-between"><h3 className="text-[16px] font-extrabold">Custom Templates <span className="ml text-[12px] font-normal text-slate-500">സ്വന്തം മോഡൽ</span></h3><button onClick={onClose} className="rounded-full bg-slate-100 p-1.5"><X size={16} /></button></div>
        <p className="mt-1 text-[12px] text-slate-500">Clone any of the 7 distinct models with your own name + colour. Layout stays parser-safe.</p>
        <label className="field-label mt-3 block">Template Name</label>
        <input className="field-input mt-1" placeholder="e.g. My Shop Staff Bio-Data" value={name} onChange={e => setName(e.target.value)} />
        <label className="field-label mt-3 block">Base Model (clone from)</label>
        <select className="field-input mt-1" value={baseId} onChange={e => setBaseId(e.target.value)}>{TEMPLATES.map(t => <option key={t.id} value={t.id}>{t.no} — {t.name}</option>)}</select>
        <label className="field-label mt-3 block">Accent Colour</label>
        <div className="mt-1.5 flex items-center gap-2">
          {['#0f766e', '#1d4ed8', '#b45309', '#7c3aed', '#0e7490', '#334155', '#166534', '#be123c'].map(c => (
            <button key={c} onClick={() => setAccent(c)} className={`h-8 w-8 rounded-full border-2 ${accent === c ? 'border-slate-900 scale-110' : 'border-white'} shadow`} style={{ background: c }} />))}
        </div>
        <button onClick={() => { if (!name.trim()) return; onSave({ ...base, id: 'custom-' + Date.now(), name: name.trim(), mlName: 'കസ്റ്റം', tagline: 'Custom • based on ' + base.name, mlTag: 'സ്വന്തം മോഡൽ', desc: `Custom template based on ${base.name}.`, accent, accentSoft: '#f1f5f9', badge: 'Custom', custom: true, baseId }); }} className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-700 py-2.5 text-[13.5px] font-extrabold text-white"><Check size={16} /> Save Custom Template</button>
        {!!customs.length && <div className="mt-4 space-y-2">{customs.map((c: any) => (
          <div key={c.id} className="flex items-center gap-2 rounded-xl border p-2.5"><span className="h-6 w-6 rounded-full" style={{ background: c.accent }} /><p className="flex-1 truncate text-[13px] font-bold">{c.name}</p><button onClick={() => onDelete(c.id)} className="text-red-500"><Trash2 size={15} /></button></div>))}</div>}
      </div>
    </div>
  );
}
