/* contact — moved out of the HTML so the CSP can drop 'unsafe-inline' */
GLINE.initShell('contact');
  /* WhatsApp card appears only when a real number is set in store.js */
  if (GLINE.CONTACT.whatsapp) {
    const card = document.getElementById('waCard');
    /* the shop's WhatsApp is a username now (@g_line111), not a phone number:
       wa.me takes the handle straight, a bare number still works too */
    const raw = String(GLINE.CONTACT.whatsapp).trim();
    const handle = raw.replace(/^@/, '');
    const isUrl = /^https?:/i.test(raw);
    const isHandle = !isUrl && /[a-z_]/i.test(handle);
    const url = isUrl ? raw : `https://wa.me/${isHandle ? handle : handle.replace(/\D/g, '')}`;
    card.hidden = false;
    card.style.cursor = 'pointer';
    document.getElementById('waText').textContent = isUrl ? raw : (isHandle ? '@' + handle : handle);
    card.addEventListener('click', () => window.open(url, '_blank', 'noopener'));
  }
