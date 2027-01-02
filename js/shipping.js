/* shipping — moved out of the HTML so the CSP can drop 'unsafe-inline' */
GLINE.initShell('shipping');
  document.getElementById('govRows').innerHTML = GLINE.GOVERNORATES
    .map(g => `<tr><td>${g.name}</td><td class="num">${g.fee} ج.م</td><td><bdi dir="ltr">${g.eta}</bdi></td></tr>`).join('');
