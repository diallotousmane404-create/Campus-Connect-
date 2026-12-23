import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
export const SUPABASE_CLE = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const supabaseConfigure = Boolean(SUPABASE_URL && SUPABASE_CLE);
export const supabase = supabaseConfigure ? createClient(SUPABASE_URL, SUPABASE_CLE) : null;
