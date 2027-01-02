// api/_lib/notify.js — order notifications. No email, no Telegram:
// the owner hears about an order through Web Push on the installed admin app
// and the new-orders counter in the panel. The helpers below stay because the
// order page and the admin copy the customer's confirmation text from them.

/** The text the owner sends the customer on WhatsApp once the order lands. */
export function customerMessage(order) {
  const lines = [
    `أهلاً ${order.customer_name || ''}،`,
    'استلمنا طلبك من G-LINE ✅',
    `كود الطلب: ${order.code}`,
    ...(Array.isArray(order.items) ? order.items.map(i => `• ${i.name} × ${i.qty} — ${i.price * i.qty} ج.م`) : []),
    `الشحن: ${order.shipping} ج.م · الإجمالي: ${order.total} ج.م`,
    order.eta ? `التوصيل المتوقع: ${order.eta}` : '',
    `تتابعي الطلب من: https://g-line-eta.vercel.app/track.html?code=${order.code}`,
  ];
  return lines.filter(Boolean).join('\n');
}

export function ownerMessage(order) {
  const items = Array.isArray(order.items) ? order.items.map(i => `${i.name}×${i.qty}`).join(' · ') : '';
  return [
    `🛍️ أوردر جديد ${order.code}`,
    `${order.customer_name || ''} — ${order.phone || ''}`,
    `${order.governorate || ''} · ${order.address || ''}`,
    items,
    `الإجمالي ${order.total} ج.م (${order.payment_method === 'cod' ? 'دفع عند الاستلام' : 'دفع كامل'})`,
  ].filter(Boolean).join('\n');
}

/** The hook checkout.js calls after an order is stored: Web Push lands here. */
export async function notifyNewOrder(order) {
  return { queued: false, reason: 'push-not-wired-yet', code: order && order.code };
}
