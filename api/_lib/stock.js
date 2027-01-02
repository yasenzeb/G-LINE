// api/_lib/stock.js — real stock movements.
// An order takes units out of gline_products.stock_qty; a cancellation puts them
// back exactly once (the guard list lives in gline_settings, no schema change).
import { supabase } from './supabase.js';

const KEY = 'stock_restored';

/** Take the ordered units out of stock. Products with stock_qty = null have no limit. */
async function debug(entry) {
  try {
    await supabase.from('gline_settings').upsert([{ key: 'stock_debug', value: entry, updated_at: new Date().toISOString() }], { onConflict: 'key' });
  } catch (e) { /* ignore */ }
}

export async function decrementStock(items, bySlug) {
  const moved = [];
  await debug({ at: new Date().toISOString(), n: (items || []).length, keys: items && items[0] ? Object.keys(items[0]) : [], first: items && items[0] ? items[0].id : null, hasMap: !!(bySlug && bySlug.get) });
  for (const it of items || []) {
    const row = bySlug && bySlug.get ? bySlug.get(it.id) : null;
    const before = row ? row.stock_qty : null;
    await debug({ at: new Date().toISOString(), id: it.id, before, qty: it.qty, product_id: it.product_id, rowFound: !!row });
    if (before === null || before === undefined) continue;
    const next = Math.max(0, Number(before) - Number(it.qty || 0));
    try {
      const { data, error } = await supabase
        .from('gline_products')
        .update({ stock_qty: next })
        .eq('id', it.product_id)
        .eq('stock_qty', before)
        .select('id,stock_qty');
      if (error) throw error;
      if (!data || !data.length) {
        /* someone else changed the number between our read and our write:
           read it again and subtract from the fresh value */
        const { data: fresh } = await supabase.from('gline_products').select('stock_qty').eq('id', it.product_id).maybeSingle();
        if (fresh && fresh.stock_qty !== null && fresh.stock_qty !== undefined) {
          await supabase.from('gline_products')
            .update({ stock_qty: Math.max(0, Number(fresh.stock_qty) - Number(it.qty || 0)) })
            .eq('id', it.product_id);
        }
      }
      moved.push({ id: it.id, qty: it.qty });
    } catch (e) {
      console.error('[stock] decrement failed', it.id, e && e.message);
    }
  }
  return moved;
}

/** Put an order's units back, once per order code. */
export async function restoreStock(order) {
  if (!order || !order.code) return { restored: false, reason: 'no-order' };
  try {
    const { data } = await supabase.from('gline_settings').select('value').eq('key', KEY).maybeSingle();
    const done = Array.isArray(data && data.value) ? data.value : [];
    if (done.includes(order.code)) return { restored: false, reason: 'already-restored' };
    for (const it of Array.isArray(order.items) ? order.items : []) {
      if (!it.product_id) continue;
      const { data: p } = await supabase.from('gline_products').select('stock_qty').eq('id', it.product_id).maybeSingle();
      if (!p || p.stock_qty === null || p.stock_qty === undefined) continue;
      await supabase.from('gline_products')
        .update({ stock_qty: Number(p.stock_qty) + Number(it.qty || 0) })
        .eq('id', it.product_id);
    }
    done.push(order.code);
    await supabase
      .from('gline_settings')
      .upsert([{ key: KEY, value: done.slice(-200), updated_at: new Date().toISOString() }], { onConflict: 'key' });
    return { restored: true };
  } catch (e) {
    console.error('[stock] restore failed', order.code, e && e.message);
    return { restored: false, reason: 'error' };
  }
}
