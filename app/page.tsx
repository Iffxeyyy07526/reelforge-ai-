
'use client';

import { useState } from 'react';
import { BRANDS, type BrandId } from '@/lib/brands';

type Scene = {
  seconds?: string | number;
  voiceover?: string;
  on_screen_text?: string;
  visual_direction?: string;
};

type Reel = {
  title?: string;
  hook?: string;
  script?: Scene[];
  caption?: string;
  hashtags?: string[];
  fact_check_notes?: string[];
  disclaimer?: string;
  quality_score?: number;
};

export default function Home() {
  const [brand, setBrand] = useState<BrandId>('kasper-fx');
  const [topic, setTopic] = useState(
    'Why most new traders misunderstand risk management'
  );
  const [language, setLanguage] = useState('Hinglish');
  const [duration, setDuration] = useState('30');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reel, setReel] = useState<Reel | null>(null);
  const [sourceChecked, setSourceChecked] = useState(false);
  const [accuracyChecked, setAccuracyChecked] = useState(false);
  const [approved, setApproved] = useState(false);

  const selected = BRANDS[brand];

  async function create() {
    setLoading(true);
    setError('');
    setReel(null);
    setApproved(false);
    setSourceChecked(false);
    setAccuracyChecked(false);

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brand,
          topic,
          language,
          duration: Number(duration)
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Could not generate the reel.');
      }

      setReel(data.reel);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  function updateScene(index: number, field: keyof Scene, value: string) {
    if (!reel) return;

    const scenes = [...(reel.script || [])];
    scenes[index] = { ...scenes[index], [field]: value };

    setReel({ ...reel, script: scenes });
    setApproved(false);
  }

  function copyContent() {
    if (!reel) return;

    const content = [
      reel.title,
      'HOOK: ' + (reel.hook || ''),
      ...(reel.script || []).map(scene =>
        `${scene.seconds || ''}\n${scene.voiceover || ''}\nON SCREEN: ${scene.on_screen_text || ''}`
      ),
      'CAPTION:\n' + (reel.caption || ''),
      (reel.hashtags || []).join(' ')
    ].join('\n\n');

    navigator.clipboard.writeText(content);
  }

  const checks = [
    {
      label: 'Script structure',
      description: 'Scenes and voiceover are present.',
      passed: Boolean(reel?.script && reel.script.length >= 2)
    },
    {
      label: 'Caption and hashtags',
      description: 'Caption is present and hashtags are separated.',
      passed: Boolean(reel?.caption && reel?.hashtags?.length)
    },
    {
      label: 'Financial claim review',
      description: 'Check every statistic, market claim and regulatory statement.',
      passed: Boolean(reel && reel.fact_check_notes?.length === 0)
    },
    {
      label: 'Human verification',
      description: 'A reviewer must confirm the sources and financial accuracy.',
      passed: sourceChecked && accuracyChecked
    }
  ];

  const score = reel?.quality_score ?? null;
  const canApprove = Boolean(
    reel && sourceChecked && accuracyChecked
  );

  return (
    <main className="min-h-screen px-4 py-5 md:px-10 md:py-9">
      <div className="mx-auto max-w-6xl">

        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.25em] text-muted">
              Private content workspace
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight md:text-3xl">
              ReelForge AI
            </h1>
          </div>
          <span className="rounded-full border border-line px-3 py-2 text-xs text-muted">
            AI Script Studio · Quality Control
          </span>
        </header>

        <section className="grid gap-5 lg:grid-cols-[.85fr_1.15fr]">

          <div className="rounded-2xl border border-line bg-panel p-5 md:p-6">
            <h2 className="text-lg font-semibold">Create a Reel</h2>
            <p className="mt-1 text-sm text-muted">
              Choose a brand and generate a reviewable script.
            </p>

            <div className="mt-6 space-y-3">
              {(['kasper-fx', 'pro-stock-fund'] as BrandId[]).map(id => (
                <button
                  key={id}
                  onClick={() => {
                    setBrand(id);
                    setReel(null);
                    setApproved(false);
                  }}
                  className={`w-full rounded-xl border p-4 text-left transition ${
                    brand === id
                      ? 'border-white/30 bg-white/[.07]'
                      : 'border-line bg-transparent hover:bg-white/[.03]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold tracking-wide">
                      {BRANDS[id].name}
                    </span>
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ background: BRANDS[id].accent }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {BRANDS[id].descriptor}
                  </p>
                </button>
              ))}
            </div>

            <label className="mt-6 block text-sm font-medium">
              Reel topic
            </label>
            <textarea
              value={topic}
              onChange={e => setTopic(e.target.value)}
              rows={4}
              maxLength={500}
              className="mt-2 w-full resize-y rounded-xl border border-line bg-ink p-3 text-sm outline-none focus:border-white/40"
            />

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium">Language</label>
                <select
                  value={language}
                  onChange={e => setLanguage(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-line bg-ink p-3 text-sm"
                >
                  <option>Hinglish</option>
                  <option>Hindi</option>
                  <option>English</option>
                  <option>Gujarati</option>
                </select>
              </div>

              <div>
                <label className="text-sm font-medium">Duration</label>
                <select
                  value={duration}
                  onChange={e => setDuration(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-line bg-ink p-3 text-sm"
                >
                  {[15, 30, 45, 60, 90].map(x => (
                    <option key={x} value={x}>{x} seconds</option>
                  ))}
                </select>
              </div>
            </div>

            <button
              onClick={create}
              disabled={loading || !topic.trim()}
              className="mt-5 w-full rounded-xl px-4 py-3.5 text-sm font-bold text-black disabled:opacity-50"
              style={{ background: selected.accent }}
            >
              {loading ? 'Generating script…' : 'Generate Reel Script'}
            </button>

            {error && (
              <p className="mt-3 rounded-lg border border-red-900 bg-red-950/40 p-3 text-sm text-red-200">
                {error}
              </p>
            )}

            <p className="mt-4 text-xs leading-5 text-muted">
              Generated financial content must be fact-checked and approved
              before publishing.
            </p>
          </div>

          <div className="min-h-[420px] rounded-2xl border border-line bg-panel p-5 md:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Quality Control</h2>
              <span className="rounded-full border border-line px-2.5 py-1 text-xs text-muted">
                Human review required
              </span>
            </div>

            {!reel ? (
              <div className="flex min-h-[340px] flex-col items-center justify-center text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-line text-2xl">
                  ✦
                </div>
                <p className="font-medium">Your script will appear here</p>
                <p className="mt-2 max-w-xs text-sm text-muted">
                  Generate a Reel to see its editorial quality report.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-5">

                <div>
                  <p className="text-xs uppercase tracking-wider text-muted">
                    {selected.name}
                  </p>
                  <h3 className="mt-1 text-xl font-bold">{reel.title}</h3>
                  <p className="mt-3 rounded-xl border border-line bg-ink p-3 text-sm font-semibold">
                    Hook: {reel.hook}
                  </p>
                </div>

                <div className="rounded-xl border border-line bg-ink p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">Editorial quality score</h3>
                    <span className="text-2xl font-bold" style={{ color: selected.accent }}>
                      {score === null ? '—' : `${score}/100`}
                    </span>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, Math.max(0, score ?? 0))}%`,
                        background: selected.accent
                      }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-muted">
                    Initial editorial heuristic only. This is not a factual
                    accuracy rating or investment assessment.
                  </p>
                </div>

                <div className="rounded-xl border border-line p-4">
                  <h3 className="font-semibold">Editorial checks</h3>
                  <div className="mt-3 space-y-3">
                    {checks.map((check, i) => (
                      <div key={i} className="flex items-start gap-3">
                        <span className={check.passed ? 'text-emerald-400' : 'text-amber-400'}>
                          {check.passed ? '✓' : '⚠'}
                        </span>
                        <div>
                          <p className="text-sm font-medium">{check.label}</p>
                          <p className="text-xs text-muted">{check.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {reel.fact_check_notes?.length ? (
                  <div className="rounded-xl border border-amber-700/50 bg-amber-950/20 p-4">
                    <h3 className="font-semibold text-amber-200">
                      Claims requiring verification
                    </h3>
                    <ul className="mt-2 list-disc space-y-2 pl-5 text-xs text-amber-100">
                      {reel.fact_check_notes.map((note, i) => (
                        <li key={i}>{note}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="rounded-xl border border-line p-3 text-sm text-muted">
                    No automatic claim flags detected. This does not mean
                    the content is factually verified.
                  </p>
                )}

                <div className="space-y-3">
                  <h3 className="font-semibold">Script editor</h3>
                  {reel.script?.map((scene, i) => (
                    <div key={i} className="rounded-xl border border-line bg-ink p-4">
                      <p className="text-xs text-muted">
                        SCENE {i + 1} · {scene.seconds}
                      </p>

                      <label className="mt-3 block text-xs font-semibold text-muted">
                        Voiceover
                      </label>
                      <textarea
                        value={scene.voiceover || ''}
                        onChange={e => updateScene(i, 'voiceover', e.target.value)}
                        rows={3}
                        className="mt-1 w-full rounded-lg border border-line bg-panel p-3 text-sm"
                      />

                      <label className="mt-3 block text-xs font-semibold text-muted">
                        On-screen text
                      </label>
                      <input
                        value={scene.on_screen_text || ''}
                        onChange={e => updateScene(i, 'on_screen_text', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-line bg-panel p-3 text-sm"
                      />

                      <label className="mt-3 block text-xs font-semibold text-muted">
                        Visual direction
                      </label>
                      <textarea
                        value={scene.visual_direction || ''}
                        onChange={e => updateScene(i, 'visual_direction', e.target.value)}
                        rows={2}
                        className="mt-1 w-full rounded-lg border border-line bg-panel p-3 text-sm"
                      />
                    </div>
                  ))}
                </div>

                <div>
                  <h3 className="font-semibold">Caption editor</h3>
                  <textarea
                    value={reel.caption || ''}
                    onChange={e => {
                      setReel({ ...reel, caption: e.target.value });
                      setApproved(false);
                    }}
                    rows={5}
                    className="mt-2 w-full rounded-xl border border-line bg-ink p-3 text-sm"
                  />
                  <p className="mt-3 text-sm font-semibold">Hashtags</p>
                  <p className="mt-1 text-sm" style={{ color: selected.accent }}>
                    {reel.hashtags?.join(' ')}
                  </p>
                </div>

                {reel.disclaimer && (
                  <p className="text-xs text-muted">{reel.disclaimer}</p>
                )}

                <div className="rounded-xl border border-line p-4">
                  <h3 className="font-semibold">Final human verification</h3>
                  <label className="mt-3 flex items-start gap-3 text-sm">
                    <input
                      type="checkbox"
                      checked={sourceChecked}
                      onChange={e => {
                        setSourceChecked(e.target.checked);
                        setApproved(false);
                      }}
                    />
                    I have checked all factual, numerical and regulatory
                    claims against reliable sources.
                  </label>
                  <label className="mt-3 flex items-start gap-3 text-sm">
                    <input
                      type="checkbox"
                      checked={accuracyChecked}
                      onChange={e => {
                        setAccuracyChecked(e.target.checked);
                        setApproved(false);
                      }}
                    />
                    I have reviewed the financial accuracy, risk language
                    and brand compliance.
                  </label>

                  <button
                    disabled={!canApprove}
                    onClick={() => setApproved(true)}
                    className="mt-4 w-full rounded-xl px-4 py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40"
                    style={{
                      background: canApprove ? selected.accent : '#555',
                      color: '#000'
                    }}
                  >
                    {approved ? 'Reviewed in this session' : 'Complete human review'}
                  </button>

                  <p className="mt-2 text-xs text-muted">
                    This review state is currently local to this browser
                    session. It does not save approval to the database or
                    authorize publishing.
                  </p>
                </div>

                <button
                  onClick={copyContent}
                  className="rounded-xl border border-line px-4 py-3 text-sm font-semibold"
                >
                  Copy edited script and caption
                </button>
              </div>
            )}
          </div>
        </section>

        <footer className="mt-8 border-t border-line pt-5 text-xs text-muted">
          Brand-specific generation · No third-party branding ·
          No automatic Instagram publishing
        </footer>
      </div>
    </main>
  );
}
