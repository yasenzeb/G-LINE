/* contact — moved out of the HTML so the CSP can drop 'unsafe-inline' */
GLINE.initShell('contact');
  /* WhatsApp card appears only when a real number is set in store.js */
  if (GLINE.CONTACT.whatsapp) {
    const card = document.getElementById('waCard');
    const num = GLINE.CONTACT.whatsapp.replace(/\D/g, '');
    card.hidden = false;
    card.style.cursor = 'pointer';
    document.getElementById('waText').textContent = GLINE.CONTACT.whatsapp;
    card.addEventListener('click', () => window.open(`https://wa.me/${num}`, '_blank', 'noopener'));
  }
