import 'server-only';
import { createClient } from '@supabase/supabase-js';
const url = process.env.SUPABASE_URL; const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) throw new Error('Supabase server environment variables are missing.');
export const supabaseAdmin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
