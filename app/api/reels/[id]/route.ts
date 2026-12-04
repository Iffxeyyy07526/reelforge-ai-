import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
export const runtime = 'nodejs';

function secondsRange(value: string | number): [number | null, number | null] {
  const match = String(value).match(/(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)/);
  return match ? [Number(match[1]), Number(match[2])] : [null, null];
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const allowed = ['title', 'hook', 'script', 'caption', 'hashtags', 'fact_check_notes', 'disclaimer', 'source_verified', 'accuracy_verified'];
    const update: Record<string, unknown> = {};
    for (const key of allowed) if (Object.prototype.hasOwnProperty.call(body, key)) update[key] = body[key];
    if (!Object.keys(update).length) return NextResponse.json({ error: 'No editable fields supplied.' }, { status: 400 });
    if (Object.prototype.hasOwnProperty.call(update, 'script') && (!Array.isArray(update.script) || (update.script as unknown[]).length > 20)) return NextResponse.json({ error: 'Invalid scene data.' }, { status: 400 });
    if (Object.prototype.hasOwnProperty.call(update, 'caption') && (typeof update.caption !== 'string' || update.caption.length > 5000)) return NextResponse.json({ error: 'Caption is too long.' }, { status: 400 });
    if (Object.prototype.hasOwnProperty.call(update, 'hashtags') && (!Array.isArray(update.hashtags) || (update.hashtags as unknown[]).length > 40)) return NextResponse.json({ error: 'Invalid hashtags.' }, { status: 400 });

    const { data: before, error: readError } = await supabaseAdmin.from('reels').select('source_verified,accuracy_verified').eq('id', id).single();
    if (readError || !before) return NextResponse.json({ error: 'Reel not found.' }, { status: 404 });

    const reviewComplete = update.source_verified === true && update.accuracy_verified === true;
    if (reviewComplete) { update.reviewed_at = new Date().toISOString(); update.status = 'approved'; }
    else if (update.source_verified === false || update.accuracy_verified === false) { update.reviewed_at = null; update.status = 'script_review'; }

    const { data, error } = await supabaseAdmin.from('reels').update(update).eq('id', id).select('id,status,source_verified,accuracy_verified,reviewed_at').single();
    if (error || !data) return NextResponse.json({ error: 'Could not save reel changes.' }, { status: 500 });

    if (Array.isArray(update.script)) {
      const script = update.script as Array<{ seconds?: string | number; voiceover?: string; on_screen_text?: string; visual_direction?: string }>;
      const { error: deleteError } = await supabaseAdmin.from('reel_scenes').delete().eq('reel_id', id);
      if (deleteError) return NextResponse.json({ error: 'Reel saved, but old scene rows could not be replaced.' }, { status: 500 });
      if (script.length) {
        const rows = script.map((scene, index) => {
          const [start, end] = secondsRange(scene.seconds ?? '');
          return { reel_id: id, scene_order: index + 1, start_second: start, end_second: end, voiceover: scene.voiceover ?? null, on_screen_text: scene.on_screen_text ?? null, visual_direction: scene.visual_direction ?? null };
        });
        const { error: sceneError } = await supabaseAdmin.from('reel_scenes').insert(rows);
        if (sceneError) return NextResponse.json({ error: 'Reel text saved, but scene table sync failed.' }, { status: 500 });
      }
    }

    const wasReviewed = before.source_verified === true && before.accuracy_verified === true;
    if (reviewComplete && !wasReviewed) {
      const { error: approvalError } = await supabaseAdmin.from('approvals').insert({ reel_id: id, stage: 'script', decision: 'approved', decided_by: 'workspace-owner', notes: 'Human source and accuracy checks confirmed.' });
      if (approvalError) return NextResponse.json({ error: 'Review saved, but approval history could not be recorded.' }, { status: 500 });
    }
    return NextResponse.json({ reel: data });
  } catch {
    return NextResponse.json({ error: 'Invalid update request.' }, { status: 400 });
  }
}
