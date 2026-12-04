'use client';

import { useCallback, useEffect, useState } from 'react';
import { BRANDS, type BrandId } from '@/lib/brands';

type Scene = { seconds?: string | number; voiceover?: string; on_screen_text?: string; visual_direction?: string };
type Reel = {
  id: string; brand_id?: string; brand_workspaces?: { brand_key?: BrandId; display_name?: string } | null;
  topic?: string; title?: string; hook?: string; script?: Scene[]; caption?: string; hashtags?: string[];
  fact_check_notes?: string[]; disclaimer?: string; quality_score?: number; status?: string;
  source_verified?: boolean; accuracy_verified?: boolean; created_at?: string;
};

export default function Home() {
  const [brand, setBrand] = useState<BrandId>('kasper-fx');
  const [topic, setTopic] = useState('Why most new traders misunderstand risk management');
  const [language, setLanguage] = useState('Hinglish');
  const [duration, setDuration] = useState('30');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reel, setReel] = useState<Reel | null>(null);
  const [history, setHistory] = useState<Reel[]>([]);
  const [sourceChecked, setSourceChecked] = useState(false);
  const [accuracyChecked, setAccuracyChecked] = useState(false);
  const [dirty, setDirty] = useState(false);
  const selected = BRANDS[brand];

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const response = await fetch('/api/reels', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not load reel history.');
      setHistory(data.reels || []);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load reel history.'); }
    finally { setHistoryLoading(false); }
  }, []);

  useEffect(() => { void loadHistory(); }, [loadHistory]);

  function openReel(item: Reel) {
    const itemBrand = item.brand_workspaces?.brand_key;
    if (itemBrand && itemBrand in BRANDS) setBrand(itemBrand);
    setReel({ ...item, script: Array.isArray(item.script) ? item.script : [] });
    setSourceChecked(Boolean(item.source_verified));
    setAccuracyChecked(Boolean(item.accuracy_verified));
    setDirty(false); setError(''); setNotice('');
  }

  async function create() {
    setLoading(true); setError(''); setNotice(''); setReel(null); setDirty(false);
    setSourceChecked(false); setAccuracyChecked(false);
    try {
      const response = await fetch('/api/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ brand, topic, language, duration: Number(duration) }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not generate the reel.');
      const created = { ...data.reel, brand_workspaces: { brand_key: brand, display_name: selected.name }, status: 'script_review' } as Reel;
      setReel(created); setNotice('Reel generated and saved to Supabase.');
      await loadHistory();
    } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); }
    finally { setLoading(false); }
  }

  function changeReel(patch: Partial<Reel>) {
    setReel(current => current ? { ...current, ...patch } : current);
    setDirty(true); setNotice('');
  }
  function updateScene(index: number, field: keyof Scene, value: string) {
    if (!reel) return;
    const scenes = [...(reel.script || [])]; scenes[index] = { ...scenes[index], [field]: value };
    changeReel({ script: scenes });
  }

  async function saveChanges(review = false) {
    if (!reel?.id) return;
    setSaving(true); setError(''); setNotice('');
    try {
      const response = await fetch(`/api/reels/${reel.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: reel.title, hook: reel.hook, script: reel.script || [], caption: reel.caption || '', hashtags: reel.hashtags || [], fact_check_notes: reel.fact_check_notes || [], disclaimer: reel.disclaimer || '', ...(review ? { source_verified: sourceChecked, accuracy_verified: accuracyChecked } : {}) })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not save changes.');
      setReel(current => current ? { ...current, ...data.reel, source_verified: data.reel.source_verified, accuracy_verified: data.reel.accuracy_verified } : current);
      setDirty(false); setNotice(review ? 'Human review saved to Supabase.' : 'Edits saved to Supabase.');
      await loadHistory();
    } catch (e) { setError(e instanceof Error ? e.message : 'Save failed.'); }
    finally { setSaving(false); }
  }

  function copyContent() {
    if (!reel) return;
    const content = [reel.title, 'HOOK: ' + (reel.hook || ''), ...(reel.script || []).map(scene => `${scene.seconds || ''}\n${scene.voiceover || ''}\nON SCREEN: ${scene.on_screen_text || ''}`), 'CAPTION:\n' + (reel.caption || ''), (reel.hashtags || []).join(' ')].join('\n\n');
    void navigator.clipboard.writeText(content).then(() => setNotice('Content copied.'));
  }

  const checks = [
    { label: 'Script structure', description: 'Scenes and voiceover are present.', passed: Boolean(reel?.script && reel.script.length >= 2) },
    { label: 'Caption and hashtags', description: 'Caption is present and hashtags are separated.', passed: Boolean(reel?.caption && reel?.hashtags?.length) },
    { label: 'Financial claim review', description: 'Check every statistic, market claim and regulatory statement.', passed: Boolean(reel && reel.fact_check_notes?.length === 0) },
    { label: 'Human verification', description: 'Reviewer confirms sources and financial accuracy.', passed: sourceChecked && accuracyChecked }
  ];
  const score = reel?.quality_score ?? null;
  const canApprove = Boolean(reel && sourceChecked && accuracyChecked);

  return <main className="min-h-screen px-4 py-5 md:px-10 md:py-9"><div className="mx-auto max-w-7xl">
    <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5"><div><p className="text-xs font-semibold uppercase tracking-[.25em] text-muted">Private content workspace</p><h1 className="mt-2 text-2xl font-bold tracking-tight md:text-3xl">ReelForge AI</h1></div><span className="rounded-full border border-line px-3 py-2 text-xs text-muted">AI Script Studio · Quality Control</span></header>
    <section className="grid gap-5 xl:grid-cols-[260px_.8fr_1.2fr]">
      <aside className="rounded-2xl border border-line bg-panel p-4"><div className="flex items-center justify-between gap-2"><h2 className="font-semibold">Saved reels</h2><button onClick={() => void loadHistory()} className="text-xs text-muted underline">Refresh</button></div><p className="mt-1 text-xs text-muted">Synced with Supabase</p>{historyLoading && <p className="mt-3 text-xs text-muted">Loading…</p>}<div className="mt-4 space-y-2">{history.map(item => <button key={item.id} onClick={() => openReel(item)} className={`w-full rounded-xl border p-3 text-left ${reel?.id === item.id ? 'border-white/40 bg-white/[.07]' : 'border-line hover:bg-white/[.03]'}`}><span className="block text-[10px] uppercase tracking-wider text-muted">{item.brand_workspaces?.display_name || item.brand_workspaces?.brand_key || 'Brand'} · {item.status || 'draft'}</span><span className="mt-1 block text-sm font-semibold">{item.title || item.topic || 'Untitled reel'}</span><span className="mt-1 block text-[11px] text-muted">{item.created_at ? new Date(item.created_at).toLocaleString() : ''}</span></button>)}{!historyLoading && history.length === 0 && <p className="text-xs text-muted">No saved reels yet.</p>}</div></aside>
      <section className="rounded-2xl border border-line bg-panel p-5 md:p-6"><h2 className="text-lg font-semibold">Create a Reel</h2><p className="mt-1 text-sm text-muted">Choose a brand and generate a reviewable script.</p><div className="mt-6 space-y-3">{(['kasper-fx', 'pro-stock-fund'] as BrandId[]).map(id => <button key={id} onClick={() => { setBrand(id); setReel(null); setNotice(''); }} className={`w-full rounded-xl border p-4 text-left ${brand === id ? 'border-white/30 bg-white/[.07]' : 'border-line hover:bg-white/[.03]'}`}><div className="flex items-center justify-between"><span className="font-bold tracking-wide">{BRANDS[id].name}</span><span className="h-2.5 w-2.5 rounded-full" style={{ background: BRANDS[id].accent }} /></div><p className="mt-1 text-xs text-muted">{BRANDS[id].descriptor}</p></button>)}</div>
        <label className="mt-6 block text-sm font-medium">Reel topic</label><textarea value={topic} onChange={e => setTopic(e.target.value)} rows={4} maxLength={500} className="mt-2 w-full resize-y rounded-xl border border-line bg-ink p-3 text-sm outline-none focus:border-white/40" />
        <div className="mt-4 grid grid-cols-2 gap-3"><div><label className="text-sm font-medium">Language</label><select value={language} onChange={e => setLanguage(e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-ink p-3 text-sm"><option>Hinglish</option><option>Hindi</option><option>English</option><option>Gujarati</option></select></div><div><label className="text-sm font-medium">Duration</label><select value={duration} onChange={e => setDuration(e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-ink p-3 text-sm">{[15,30,45,60,90].map(x => <option key={x} value={x}>{x} seconds</option>)}</select></div></div>
        <button onClick={create} disabled={loading || !topic.trim()} className="mt-5 w-full rounded-xl px-4 py-3.5 text-sm font-bold text-black disabled:opacity-50" style={{ background: selected.accent }}>{loading ? 'Generating script…' : 'Generate Reel Script'}</button><p className="mt-4 text-xs leading-5 text-muted">Generated financial content must be fact-checked and approved before publishing.</p>
      </section>
      <section className="min-h-[420px] rounded-2xl border border-line bg-panel p-5 md:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">Quality Control & Editor</h2>{reel && <span className="rounded-full border border-line px-2.5 py-1 text-xs text-muted">{reel.status || 'script_review'}</span>}</div>
        {!reel ? <div className="flex min-h-[340px] flex-col items-center justify-center text-center"><div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-line text-2xl">✦</div><p className="font-medium">Select a saved reel or generate one</p><p className="mt-2 max-w-xs text-sm text-muted">Saved scripts load from Supabase and can be edited here.</p></div> : <div className="mt-5 space-y-5">
          <div><p className="text-xs uppercase tracking-wider text-muted">{selected.name}</p><input value={reel.title || ''} onChange={e => changeReel({ title: e.target.value })} className="mt-1 w-full rounded-lg border border-line bg-ink p-2 text-xl font-bold" placeholder="Reel title"/><label className="mt-3 block text-xs font-semibold text-muted">Hook</label><textarea value={reel.hook || ''} onChange={e => changeReel({ hook: e.target.value })} rows={2} className="mt-1 w-full rounded-xl border border-line bg-ink p-3 text-sm"/></div>
          <div className="rounded-xl border border-line bg-ink p-4"><div className="flex items-center justify-between"><h3 className="font-semibold">Editorial quality score</h3><span className="text-2xl font-bold" style={{ color: selected.accent }}>{score === null ? '—' : `${score}/100`}</span></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: `${Math.min(100, Math.max(0, score ?? 0))}%`, background: selected.accent }}/></div><p className="mt-2 text-xs text-muted">Editorial heuristic only; not a factual accuracy rating.</p></div>
          <div className="rounded-xl border border-line p-4"><h3 className="font-semibold">Editorial checks</h3><div className="mt-3 space-y-3">{checks.map((check, i) => <div key={i} className="flex items-start gap-3"><span className={check.passed ? 'text-emerald-400' : 'text-amber-400'}>{check.passed ? '✓' : '⚠'}</span><div><p className="text-sm font-medium">{check.label}</p><p className="text-xs text-muted">{check.description}</p></div></div>)}</div></div>
          {reel.fact_check_notes?.length ? <div className="rounded-xl border border-amber-700/50 bg-amber-950/20 p-4"><h3 className="font-semibold text-amber-200">Claims requiring verification</h3><ul className="mt-2 list-disc space-y-2 pl-5 text-xs text-amber-100">{reel.fact_check_notes.map((note, i) => <li key={i}>{note}</li>)}</ul></div> : <p className="rounded-xl border border-line p-3 text-sm text-muted">No automatic claim flags detected. This does not mean the content is factually verified.</p>}
          <div className="space-y-3"><h3 className="font-semibold">Script editor</h3>{(reel.script || []).map((scene, i) => <div key={i} className="rounded-xl border border-line bg-ink p-4"><p className="text-xs text-muted">SCENE {i + 1} · {scene.seconds}</p><label className="mt-3 block text-xs font-semibold text-muted">Voiceover</label><textarea value={scene.voiceover || ''} onChange={e => updateScene(i, 'voiceover', e.target.value)} rows={3} className="mt-1 w-full rounded-lg border border-line bg-panel p-3 text-sm"/><label className="mt-3 block text-xs font-semibold text-muted">On-screen text</label><input value={scene.on_screen_text || ''} onChange={e => updateScene(i, 'on_screen_text', e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-panel p-3 text-sm"/><label className="mt-3 block text-xs font-semibold text-muted">Visual direction</label><textarea value={scene.visual_direction || ''} onChange={e => updateScene(i, 'visual_direction', e.target.value)} rows={2} className="mt-1 w-full rounded-lg border border-line bg-panel p-3 text-sm"/></div>)}</div>
          <div><h3 className="font-semibold">Caption editor</h3><textarea value={reel.caption || ''} onChange={e => changeReel({ caption: e.target.value })} rows={5} className="mt-2 w-full rounded-xl border border-line bg-ink p-3 text-sm"/><label className="mt-3 block text-sm font-semibold">Hashtags (space-separated)</label><input value={(reel.hashtags || []).join(' ')} onChange={e => changeReel({ hashtags: e.target.value.split(/\s+/).filter(Boolean) })} className="mt-2 w-full rounded-xl border border-line bg-ink p-3 text-sm"/></div>
          {reel.disclaimer && <p className="text-xs text-muted">{reel.disclaimer}</p>}
          <div className="rounded-xl border border-line p-4"><h3 className="font-semibold">Human verification</h3><label className="mt-3 flex items-start gap-3 text-sm"><input type="checkbox" checked={sourceChecked} onChange={e => { setSourceChecked(e.target.checked); setDirty(true); }}/><span>I checked factual, numerical and regulatory claims against reliable sources.</span></label><label className="mt-3 flex items-start gap-3 text-sm"><input type="checkbox" checked={accuracyChecked} onChange={e => { setAccuracyChecked(e.target.checked); setDirty(true); }}/><span>I reviewed financial accuracy, risk language and brand compliance.</span></label><button disabled={!canApprove || saving} onClick={() => void saveChanges(true)} className="mt-4 w-full rounded-xl px-4 py-3 text-sm font-bold disabled:opacity-40" style={{ background: canApprove ? selected.accent : '#555', color: '#000' }}>{saving ? 'Saving…' : 'Save human review to database'}</button><p className="mt-2 text-xs text-muted">Approval is recorded in Supabase. It does not authorize publishing or video rendering.</p></div>
          <div className="flex flex-wrap gap-2"><button disabled={!dirty || saving} onClick={() => void saveChanges(false)} className="rounded-xl px-4 py-3 text-sm font-bold text-black disabled:opacity-40" style={{ background: selected.accent }}>{saving ? 'Saving…' : 'Save edits'}</button><button onClick={copyContent} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Copy script and caption</button></div>
          {dirty && <p className="text-xs text-amber-300">Unsaved changes — save edits before leaving this reel.</p>}
        </div>}
        {notice && <p className="mt-4 rounded-lg border border-emerald-900 bg-emerald-950/30 p-3 text-sm text-emerald-200">{notice}</p>}{error && <p className="mt-4 rounded-lg border border-red-900 bg-red-950/40 p-3 text-sm text-red-200">{error}</p>}
      </section>
    </section>
    <footer className="mt-8 border-t border-line pt-5 text-xs text-muted">Brand-specific generation · No third-party branding · No automatic Instagram publishing</footer>
  </div></main>;
}
