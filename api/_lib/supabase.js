// api/_lib/supabase.js — service-role client (never exposed to the browser)
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;

export const supabase = url && key
  ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;

export const PRODUCTS_BUCKET = process.env.PRODUCTS_BUCKET || 'gline-products';
export const RECEIPTS_BUCKET = process.env.RECEIPTS_BUCKET || 'gline-receipts';

export function requireDb() {
  if (!supabase) {
    const err = new Error('Supabase is not configured (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY)');
    err.statusCode = 500;
    throw err;
  }
  return supabase;
}
