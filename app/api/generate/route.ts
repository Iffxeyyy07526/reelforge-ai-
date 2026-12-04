import { NextResponse } from 'next/server';
import { BRANDS, type BrandId } from '@/lib/brands';
import { generateReel } from '@/lib/gemini';
import { supabaseAdmin } from '@/lib/supabase-admin';
export const runtime = 'nodejs';
function secondsRange(value: string | number): [number | null, number | null] {
  const match = String(value).match(/(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)/);
  return match ? [Number(match[1]), Number(match[2])] : [null, null];
}
export async function POST(request: Request) {
  try {
    const body = await request.json(); const brandId = body.brand as BrandId;
    const topic = String(body.topic || '').trim(); const language = String(body.language || 'Hinglish'); const duration = Number(body.duration || 30);
    if (!(brandId in BRANDS)) return NextResponse.json({ error: 'Choose a valid brand.' }, { status: 400 });
    if (!topic || topic.length > 500) return NextResponse.json({ error: 'Enter a topic (maximum 500 characters).' }, { status: 400 });
    if (![15,30,45,60,90].includes(duration)) return NextResponse.json({ error: 'Unsupported duration.' }, { status: 400 });
    const reel = await generateReel(BRANDS[brandId], topic, language, duration);
    const { data: workspace, error: workspaceError } = await supabaseAdmin.from('brand_workspaces').select('id').eq('brand_key', brandId).single();
    if (workspaceError || !workspace) throw new Error('Brand workspace is missing in Supabase.');
    const { data: saved, error: saveError } = await supabaseAdmin.from('reels').insert({ brand_id: workspace.id, topic, language, duration_seconds: duration, status: 'script_review', title: reel.title, hook: reel.hook, script: reel.script, caption: reel.caption, hashtags: reel.hashtags, fact_check_notes: reel.fact_check_notes, disclaimer: reel.disclaimer, quality_score: reel.quality_score }).select('id').single();
    if (saveError || !saved) throw new Error('The reel was generated but could not be saved. Please retry.');
    const scenes = reel.script.map((scene, index) => { const [start, end] = secondsRange(scene.seconds); return { reel_id: saved.id, scene_order: index + 1, start_second: start, end_second: end, voiceover: scene.voiceover, on_screen_text: scene.on_screen_text, visual_direction: scene.visual_direction }; });
    const { error: scenesError } = await supabaseAdmin.from('reel_scenes').insert(scenes);
    if (scenesError) { await supabaseAdmin.from('reels').delete().eq('id', saved.id); throw new Error('Could not save reel scenes. Please regenerate.'); }
    return NextResponse.json({ brand: brandId, reel: { ...reel, id: saved.id } });
  } catch (error) { const message = error instanceof Error ? error.message : 'Generation failed.'; return NextResponse.json({ error: message }, { status: 500 }); }
}
