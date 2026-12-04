import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
export const runtime = 'nodejs';
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params; const body = await request.json();
    const allowed = ['title','hook','script','caption','hashtags','fact_check_notes','disclaimer','source_verified','accuracy_verified'];
    const update: Record<string, unknown> = {};
    for (const key of allowed) if (Object.prototype.hasOwnProperty.call(body, key)) update[key] = body[key];
    if (!Object.keys(update).length) return NextResponse.json({ error: 'No editable fields supplied.' }, { status: 400 });
    if (update.script && (!Array.isArray(update.script) || update.script.length > 20)) return NextResponse.json({ error: 'Invalid scene data.' }, { status: 400 });
    if (update.caption && (typeof update.caption !== 'string' || update.caption.length > 5000)) return NextResponse.json({ error: 'Caption is too long.' }, { status: 400 });
    if (update.source_verified === true && update.accuracy_verified === true) { update.reviewed_at = new Date().toISOString(); update.status = 'approved'; }
    else if (update.source_verified === false || update.accuracy_verified === false) { update.reviewed_at = null; update.status = 'script_review'; }
    const { data, error } = await supabaseAdmin.from('reels').update(update).eq('id', id).select('id,status,source_verified,accuracy_verified,reviewed_at').single();
    if (error) return NextResponse.json({ error: 'Could not save reel changes.' }, { status: 500 });
    if (update.status === 'approved') await supabaseAdmin.from('approvals').insert({ reel_id: id, stage: 'script', decision: 'approved', decided_by: 'workspace-owner', notes: 'Human source and accuracy checks confirmed.' });
    return NextResponse.json({ reel: data });
  } catch { return NextResponse.json({ error: 'Invalid update request.' }, { status: 400 }); }
}
