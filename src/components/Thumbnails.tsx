// Compact CSS thumbnail miniatures — one distinct miniature per model
export function Mini({ id }: { id: string }) {
  const bar = (w: string, c = 'bg-slate-300') => <div className={`h-[5px] rounded-full ${c}`} style={{ width: w }} />;
  switch (id) {
    case 'classic-biodata': return (
      <div className="thumb-paper flex h-full flex-col gap-[6px] rounded-lg p-3">
        <div className="border-2 border-double border-teal-700 py-1 text-center text-[9px] font-extrabold tracking-[0.3em] text-teal-800">BIO-DATA</div>
        <div className="flex gap-2"><div className="flex-1 space-y-[4px]">{bar('90%')}{bar('70%')}{bar('80%')}{bar('60%')}{bar('85%')}</div><div className="h-12 w-10 shrink-0 border border-teal-700 bg-teal-50" /></div>
        <div className="grid grid-cols-4 gap-[3px]">{Array.from({ length: 8 }).map((_, i) => <div key={i} className={`h-[9px] rounded-[2px] ${i < 4 ? 'bg-teal-700' : 'bg-teal-100'}`} />)}</div>
        <div className="mt-auto flex justify-between">{bar('30%', 'bg-slate-300')}{bar('30%', 'bg-teal-700')}</div>
      </div>
    );
    case 'photo-cv': return (
      <div className="thumb-paper flex h-full flex-col overflow-hidden rounded-lg">
        <div className="flex gap-2 bg-gradient-to-r from-blue-950 to-blue-600 p-2.5">
          <div className="h-11 w-9 shrink-0 border-2 border-white bg-blue-200" />
          <div className="flex-1 space-y-[4px]"><div className="h-[7px] w-3/4 rounded bg-white" /><div className="h-[5px] w-1/2 rounded bg-amber-400" />{bar('80%', 'bg-blue-200')}{bar('65%', 'bg-blue-200')}</div>
        </div>
        <div className="space-y-[5px] p-2.5">{bar('55%', 'bg-blue-800')}{bar('95%')}{bar('90%')}<div className="flex gap-1">{['bg-slate-900', 'bg-slate-900', 'bg-slate-900'].map((c, i) => <div key={i} className={`h-[11px] w-12 rounded-full ${c}`} />)}</div></div>
      </div>
    );
    case 'gulf-cv': return (
      <div className="thumb-paper flex h-full flex-col overflow-hidden rounded-lg">
        <div className="border-b-[3px] border-amber-500 bg-stone-900 p-2.5"><div className="h-[7px] w-2/3 rounded bg-white" /><div className="mt-1 h-[5px] w-1/3 rounded bg-amber-400" /></div>
        <div className="grid grid-cols-3 gap-1 p-2">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="rounded border border-amber-300 bg-amber-50 py-[5px] text-center text-[5px] font-bold text-amber-700">PASS</div>)}</div>
        <div className="space-y-[4px] px-2.5 pb-2.5">{bar('60%', 'bg-stone-800')}{bar('92%')}{bar('88%')}<div className="flex gap-1"><div className="h-[11px] w-14 rounded bg-amber-500" /><div className="h-[11px] w-14 rounded border border-amber-400 bg-amber-50" /></div></div>
      </div>
    );
    case 'profile-grid': return (
      <div className="thumb-paper flex h-full flex-col overflow-hidden rounded-lg">
        <div className="bg-gradient-to-br from-violet-900 to-fuchsia-700 p-2.5"><div className="flex items-center gap-2"><div className="h-8 w-7 rounded-md border-2 border-white bg-fuchsia-200" /><div className="flex-1"><div className="h-[7px] w-3/4 rounded bg-white" /><div className="mt-1 h-[4px] w-1/2 rounded bg-fuchsia-300" /></div></div></div>
        <div className="grid grid-cols-3 gap-1 p-2">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="rounded border border-violet-200 bg-white px-1 py-[4px] shadow-sm"><div className="h-[3px] w-2/3 rounded bg-violet-400" /><div className="mt-[3px] h-[4px] w-full rounded bg-slate-200" /></div>)}</div>
        <div className="mx-2 mb-2 rounded bg-slate-900 p-1.5"><div className="h-[4px] w-1/3 rounded bg-fuchsia-400" /><div className="mt-1 h-[4px] w-5/6 rounded bg-slate-500" /></div>
      </div>
    );
    case 'academic-cv': return (
      <div className="thumb-paper flex h-full flex-col gap-[5px] rounded-lg p-2.5">
        <div className="border-b-2 border-cyan-800 pb-1 text-center"><div className="mx-auto h-[7px] w-1/2 rounded bg-cyan-900" /><div className="mx-auto mt-1 h-[4px] w-1/3 rounded bg-cyan-500" /></div>
        <div className="grid grid-cols-4 gap-[3px]">{Array.from({ length: 12 }).map((_, i) => <div key={i} className={`h-[8px] rounded-[2px] ${i < 4 ? 'bg-cyan-800' : 'bg-cyan-100'}`} />)}</div>
        <div className="border-l-[3px] border-cyan-700 bg-cyan-50 p-1">{bar('85%')}{bar('70%')}</div>
        <div className="grid grid-cols-2 gap-1">{bar('100%')}{bar('100%')}</div>
      </div>
    );
    case 'minimal-biodata': return (
      <div className="thumb-paper flex h-full flex-col gap-[6px] rounded-lg p-3">
        <div className="flex justify-between border-b-2 border-slate-900 pb-2"><div className="space-y-[4px]"><div className="h-[3px] w-10 rounded bg-slate-400" /><div className="h-[8px] w-24 rounded bg-slate-900" />{bar('90%')}</div><div className="h-10 w-8 rounded border border-slate-300 bg-slate-100" /></div>
        {[0, 1, 2].map(i => <div key={i} className="flex gap-2"><div className="h-[5px] w-1/4 rounded bg-slate-200" /><div className="h-[5px] flex-1 rounded bg-slate-300" /></div>)}
        <div className="mt-auto border-t border-slate-200 pt-1">{bar('60%')}</div>
      </div>
    );
    case 'ats-cv': return (
      <div className="thumb-paper flex h-full flex-col gap-[5px] rounded-lg p-3">
        <div className="h-[9px] w-2/3 rounded-sm bg-black" /><div className="h-[5px] w-1/2 rounded-sm bg-neutral-400" />
        <div className="h-[4px] w-full bg-black" />
        {['SUMMARY', 'SKILLS', 'EXPERIENCE', 'EDUCATION'].map(h => (
          <div key={h}><p className="border-b border-black text-[6px] font-extrabold tracking-widest">{h}</p><div className="mt-[3px] space-y-[3px]">{bar('95%', 'bg-neutral-300')}{bar('88%', 'bg-neutral-300')}</div></div>
        ))}
      </div>
    );
    default: return <div className="thumb-paper h-full rounded-lg bg-white" />;
  }
}
