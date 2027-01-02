/* index — moved out of the HTML so the CSP can drop 'unsafe-inline' */
GLINE.initShell('home');
  GLINE.loadData();

  let pick = 'olive';

  function addAndCheckout(id) {
    GLINE.addToCart(id);
    location.href = 'checkout.html';
  }

  function renderHome() {
    /* collection cards */
    document.getElementById('homeGrid').innerHTML = GLINE.COLORS.map((c, i) => `
      <article class="pcard" data-reveal>
        <a class="pcard-media" href="product.html?color=${encodeURIComponent(c.id)}" aria-label="شنطة G-LINE — ${GLINE.esc(c.ar)}">
          <span class="pcard-num">0${i + 1}</span>
          <img class="cut" src="${GLINE.esc(c.img)}" width="700" height="700" alt="شنطة G-LINE — ${GLINE.esc(c.ar)}" loading="lazy" />
          <img class="alt" src="${GLINE.esc(c.alt)}" width="1200" height="1200" alt="" aria-hidden="true" loading="lazy" />
          <span class="pcard-dot" style="background:${GLINE.esc(c.hex)}" aria-hidden="true"></span>
        </a>
        <span class="pcard-badge">${c.outOfStock ? '<span class="badge-oos">نفد المخزون</span>' : (c.badge ? `<span class="badge-oos" style="background:var(--brand-soft,#FBE7EE);color:var(--brand-deep,#8C1B44);border-color:var(--brand-line,#F3C6CE)">${GLINE.esc(c.badge)}</span>` : '')}</span>
        <span class="pcard-en">${GLINE.esc(c.en)}</span>
        <h3><a href="product.html?color=${encodeURIComponent(c.id)}">شنطة G-LINE — ${GLINE.esc(c.ar)}</a></h3>
        <div class="pcard-price">${GLINE.priceOf(c.id)} <span>ج.م</span></div>
        <div class="pcard-actions">
          ${c.outOfStock
            ? `<button type="button" class="btn btn-ghost" disabled style="opacity:.6;cursor:not-allowed">نفد المخزون</button>`
            : `<button type="button" class="btn btn-primary" data-ev="click" data-fn="GLINE.addToCart" data-args='[${JSON.stringify(c.id)}]'>ضيفي للحقيبة</button>
               <button type="button" class="btn btn-ghost" data-ev="click" data-fn="addAndCheckout" data-args='["${c.id}"]'>ابدئي الطلب</button>`}
        </div>
      </article>`).join('');

    /* reviews */
    const reviewsBox = document.getElementById('homeReviews');
    reviewsBox.innerHTML = GLINE.REVIEWS.length ? GLINE.REVIEWS.map(r => `
      <article class="review" data-reveal>
        <div class="stars" aria-label="5 من 5">${GLINE.stars(5)}</div>
        <p>«${GLINE.esc(r.text)}»</p>
        <div class="review-meta"><strong>${GLINE.esc(r.name)}</strong><span>${GLINE.esc(r.city)} · ${GLINE.esc(r.color)}</span></div>
      </article>`).join('')
      : `<div class="panel empty" data-reveal><h2>لسه مفيش آراء</h2><p>أول رأي هيبقى ليكي. اكتبيه تحت وهننشره بعد المراجعة.</p></div>`;

    /* colour picker */
    const pickChips = document.getElementById('pickChips');
    if (!pickChips.querySelector('.swatch')) {
      pickChips.innerHTML = GLINE.swatchHTML(pick);
      pickChips.addEventListener('click', e => {
        const b = e.target.closest('.swatch');
        if (b) renderPick(b.dataset.color);
      });
    }
    if (!GLINE.COLORS.some(c => c.id === pick)) pick = GLINE.COLORS[0].id;
    renderPick(pick);

    /* bag rail */
    const railItem = c => `<a href="product.html?color=${c.id}" aria-label="شنطة G-LINE — ${c.ar}"><figure><img src="${c.img}" width="120" height="120" alt="شنطة G-LINE بلون ${c.ar}" loading="lazy" /><figcaption>${c.ar}</figcaption></figure></a>`;
    document.getElementById('rail').innerHTML = GLINE.COLORS.map(railItem).join('');

    /* review form (front-end only) */
    const rvColor = document.getElementById('rvColor');
    rvColor.innerHTML = GLINE.COLORS.map(c => `<option value="${c.ar}">${c.ar}</option>`).join('');
    const reviewForm = document.getElementById('reviewForm');
    if (reviewForm && !reviewForm.dataset.bound) {
      reviewForm.dataset.bound = '1';
      reviewForm.onsubmit = async e => {
        e.preventDefault();
        const btn = reviewForm.querySelector('button[type="submit"]');
        const name = document.getElementById('rvName').value.trim();
        const text = document.getElementById('rvText').value.trim();
        if (name.length < 2 || text.length < 5) { GLINE.toast('اكتبي اسمك ورأيك الأول'); return; }
        if (btn) { btn.disabled = true; btn.textContent = 'بيتبعت…'; }
        try {
          const res = await fetch(`${GLINE.API || ''}/api/reviews`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name,
              text,
              city: document.getElementById('rvCity').value.trim(),
              color: document.getElementById('rvColor').value,
            }),
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data || !data.success) throw new Error((data && data.error) || 'مقدرناش نبعت رأيك.');
          GLINE.toast('شكراً! رأيك وصلنا وهينشر بعد المراجعة');
          e.target.reset();
        } catch (err) {
          GLINE.toast(err.message || 'مقدرناش نبعت رأيك — جرّبي تاني.');
        } finally {
          if (btn) { btn.disabled = false; btn.textContent = 'إرسال الرأي'; }
        }
      };
    }

    GLINE.initTickers();
    GLINE.refreshReveals();
  }

  function renderPick(id) {
    pick = id;
    const c = GLINE.getColor(id);
    const pickImg = document.getElementById('pickImg');
    const pickDesc = document.getElementById('pickDesc');
    const pickCta = document.getElementById('pickCta');
    const pickChips = document.getElementById('pickChips');
    pickImg.classList.add('fade');
    setTimeout(() => {
      pickImg.src = c.studio;
      pickImg.alt = `شنطة G-LINE — ${c.ar}`;
      pickImg.classList.remove('fade');
    }, 130);
    pickDesc.textContent = c.desc;
    pickCta.textContent = `اطلبي ${c.ar}`;
    pickCta.href = `product.html?color=${c.id}`;
    pickChips.innerHTML = GLINE.swatchHTML(id);
    pickChips.querySelectorAll('.swatch').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.color === id)));
  }

  renderHome();
  GLINE.onData(renderHome);
