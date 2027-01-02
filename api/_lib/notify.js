// api/_lib/notify.js — optional Telegram ping for a new order
export async function notifyNewOrder(order) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;

  const lines = [
    `🛍️ طلب جديد ${order.code}`,
    `${order.customer_name} — ${order.phone}`,
    `${order.governorate || ''} · ${order.payment_method || ''}`,
    (order.items || []).map(i => `${i.name} ×${i.qty}`).join('، '),
    `الإجمالي: ${order.total} ج.م`,
  ].filter(Boolean);

  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: lines.join('\n'), disable_web_page_preview: true }),
    });
  } catch (err) {
    console.error('[notify]', err.message);
  }
}
