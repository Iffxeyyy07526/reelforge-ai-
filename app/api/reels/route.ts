import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
export const runtime = 'nodejs';
export async function GET() {
  const { data, error } = await supabaseAdmin.from('reels').select('id,brand_id,topic,language,duration_seconds,status,title,hook,script,caption,hashtags,fact_check_notes,disclaimer,quality_score,source_verified,accuracy_verified,reviewed_at,created_at,brand_workspaces(brand_key,display_name)').order('created_at', { ascending: false }).limit(100);
  if (error) return NextResponse.json({ error: 'Could not load reel history.' }, { status: 500 });
  return NextResponse.json({ reels: data });
}
