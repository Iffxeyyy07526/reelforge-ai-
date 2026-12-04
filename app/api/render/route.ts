import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const reelId = String(body.reelId || '').trim();

    if (!reelId) {
      return NextResponse.json(
        { error: 'Reel ID is required.' },
        { status: 400 }
      );
    }

    const { data: reel, error: reelError } = await supabaseAdmin
      .from('reels')
      .select('id,status,source_verified,accuracy_verified')
      .eq('id', reelId)
      .single();

    if (reelError || !reel) {
      return NextResponse.json(
        { error: 'Reel not found.' },
        { status: 404 }
      );
    }

    if (
      reel.status !== 'approved' ||
      reel.source_verified !== true ||
      reel.accuracy_verified !== true
    ) {
      return NextResponse.json(
        { error: 'Complete both human verification checks before rendering.' },
        { status: 409 }
      );
    }

    const { data: existing } = await supabaseAdmin
      .from('render_jobs')
      .select('id,status')
      .eq('reel_id', reelId)
      .in('status', ['queued', 'processing'])
      .limit(1)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({
        message: 'A render job already exists.',
        job: existing
      });
    }

    const { data: job, error: jobError } = await supabaseAdmin
      .from('render_jobs')
      .insert({
        reel_id: reelId,
        status: 'queued',
        progress: 0
      })
      .select('*')
      .single();

    if (jobError || !job) {
      return NextResponse.json(
        { error: 'Could not create render job.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ message: 'Render job queued.', job });
  } catch {
    return NextResponse.json(
      { error: 'Invalid render request.' },
      { status: 400 }
    );
  }
}
