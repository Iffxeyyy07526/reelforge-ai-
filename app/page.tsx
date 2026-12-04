'use client';
import { useState } from 'react';
import { BRANDS, type BrandId } from '@/lib/brands';

type Reel = { title?: string; hook?: string; script?: { seconds?: string | number; voiceover?: string; on_screen_text?: string; visual_direction?: string }[]; caption?: string; hashtags?: string[]; fact_check_notes?: string[]; disclaimer?: string };
export default function Home() {
  const [brand, setBrand] = useState<BrandId>('kasper-fx');
  const [topic, setTopic] = useState('Why most new traders misunderstand risk management');
  const [language, setLanguage] = useState('Hinglish');
  const [duration, setDuration] = useState('30');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reel, setReel] = useState<Reel | null>(null);
  const selected = BRANDS[brand];
  async function create() {
    setLoading(true); setError(''); setReel(null);
    try {
      const response = await fetch('/api/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ brand, topic, language, duration: Number(duration) }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not generate the reel.');
      setReel(data.reel);
    } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); }
    finally { setLoading(false); }
  }
  return <main className="min-h-screen px-4 py-5 md:px-10 md:py-9">
    <div className="mx-auto max-w-6xl">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
        <div><p className="text-xs font-semibold uppercase tracking-[.25em] text-muted">Private content workspace</p><h1 className="mt-2 text-2xl font-bold tracking-tight md:text-3xl">Brand Reel Studio</h1></div>
        <span className="rounded-full border border-line px-3 py-2 text-xs text-muted">AI script studio · MVP</span>
      </header>
      <section className="grid gap-5 lg:grid-cols-[.85fr_1.15fr]">
        <div className="rounded-2xl border border-line bg-panel p-5 md:p-6">
          <h2 className="text-lg font-semibold">Create a Reel</h2><p className="mt-1 text-sm text-muted">Choose a brand and generate a reviewable script.</p>
          <div className="mt-6 space-y-3">
            {(['kasper-fx','pro-stock-fund'] as BrandId[]).map(id => <button key={id} onClick={() => { setBrand(id); setReel(null); }} className={`w-full rounded-xl border p-4 text-left transition ${brand===id?'border-white/30 bg-white/[.07]':'border-line bg-transparent hover:bg-white/[.03]'}`}>
              <div className="flex items-center justify-between"><span className="font-bold tracking-wide">{BRANDS[id].name}</span><span className="h-2.5 w-2.5 rounded-full" style={{background:BRANDS[id].accent}} /></div><p className="mt-1 text-xs text-muted">{BRANDS[id].descriptor}</p>
            </button>)}
          </div>
          <label className="mt-6 block text-sm font-medium">Reel topic</label><textarea value={topic} onChange={e=>setTopic(e.target.value)} rows={4} maxLength={500} className="mt-2 w-full resize-y rounded-xl border border-line bg-ink p-3 text-sm outline-none focus:border-white/40" placeholder="What should this Reel explain?" />
          <div className="mt-4 grid grid-cols-2 gap-3"><div><label className="text-sm font-medium">Language</label><select value={language} onChange={e=>setLanguage(e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-ink p-3 text-sm"><option>Hinglish</option><option>Hindi</option><option>English</option><option>Gujarati</option></select></div><div><label className="text-sm font-medium">Duration</label><select value={duration} onChange={e=>setDuration(e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-ink p-3 text-sm">{[15,30,45,60,90].map(x=><option key={x} value={x}>{x} seconds</option>)}</select></div></div>
          <button onClick={create} disabled={loading||!topic.trim()} className="mt-5 w-full rounded-xl px-4 py-3.5 text-sm font-bold text-black disabled:cursor-not-allowed disabled:opacity-50" style={{background:selected.accent}}>{loading?'Generating script…':'Generate Reel Script'}</button>
          {error && <p className="mt-3 rounded-lg border border-red-900 bg-red-950/40 p-3 text-sm text-red-200">{error}</p>}
          <p className="mt-4 text-xs leading-5 text-muted">Generated financial content must be fact-checked and approved before publishing. No trades, returns or product terms are verified automatically.</p>
        </div>
        <div className="min-h-[420px] rounded-2xl border border-line bg-panel p-5 md:p-6">
          <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">Script review</h2><span className="rounded-full border border-line px-2.5 py-1 text-xs text-muted">Human approval required</span></div>
          {!reel ? <div className="flex min-h-[340px] flex-col items-center justify-center text-center"><div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-line text-2xl">✦</div><p className="font-medium">Your script will appear here</p><p className="mt-2 max-w-xs text-sm text-muted">Select a brand, enter a topic and generate your first Reel script.</p></div> : <div className="mt-5 space-y-5"><div><p className="text-xs uppercase tracking-wider text-muted">{selected.name}</p><h3 className="mt-1 text-xl font-bold">{reel.title}</h3><p className="mt-3 rounded-xl border border-line bg-ink p-3 text-sm font-semibold">Hook: {reel.hook}</p></div><div className="space-y-3">{reel.script?.map((beat,i)=><div key={i} className="rounded-xl border border-line bg-ink p-4"><div className="flex justify-between text-xs text-muted"><span>SCENE {i+1}</span><span>{beat.seconds}s</span></div><p className="mt-2 text-sm leading-6">{beat.voiceover}</p>{beat.on_screen_text&&<p className="mt-2 text-sm font-bold" style={{color:selected.accent}}>ON SCREEN: {beat.on_screen_text}</p>}{beat.visual_direction&&<p className="mt-2 text-xs text-muted">Visual: {beat.visual_direction}</p>}</div>)}</div><div><h4 className="text-sm font-semibold">Caption</h4><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted">{reel.caption}</p><p className="mt-2 text-sm" style={{color:selected.accent}}>{reel.hashtags?.join(' ')}</p></div>{reel.fact_check_notes?.length ? <div className="rounded-xl border border-amber-700/50 bg-amber-950/20 p-3"><h4 className="text-sm font-semibold text-amber-200">Fact-check before approval</h4><ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-amber-100">{reel.fact_check_notes.map((n,i)=><li key={i}>{n}</li>)}</ul></div>:null}{reel.disclaimer&&<p className="text-xs text-muted">{reel.disclaimer}</p>}<button onClick={()=>navigator.clipboard.writeText([reel.title,reel.hook,...(reel.script||[]).map(s=>s.voiceover),reel.caption,(reel.hashtags||[]).join(' ')].filter(Boolean).join('\n\n'))} className="rounded-xl border border-line px-4 py-2.5 text-sm font-semibold hover:bg-white/[.04]">Copy script and caption</button></div>}
        </div>
      </section>
      <footer className="mt-8 border-t border-line pt-5 text-xs text-muted">Brand-specific generation · No third-party branding · No automatic Instagram publishing</footer>
    </div>
  </main>;
}
