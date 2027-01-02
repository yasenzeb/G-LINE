/* admin — moved out of the HTML so the CSP can drop 'unsafe-inline' */
/* ══ AUTH ══ */
const SESSION_KEY='kadry_admin_auth';
const MAX_ATTEMPTS=5;
let loginAttempts=0,lockUntil=0;

/* The session is a signed token with an expiry, never the password. */
function readSession(){
  try{
    const raw=localStorage.getItem(SESSION_KEY);
    if(!raw)return null;
    const s=JSON.parse(raw);
    if(!s||!s.token||!s.exp||s.exp<=Date.now()){
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return s;
  }catch(e){
    /* older builds stored the plain password here — drop it */
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
}
function showLogin(message){
  localStorage.removeItem(SESSION_KEY);
  const app=document.getElementById('admin-app');
  if(app)app.classList.remove('visible');
  const ls=document.getElementById('login-screen');
  if(ls)ls.style.display='flex';
  if(message){
    const e=document.getElementById('login-error');
    if(e)e.textContent=message;
  }
}
function checkAuth(){
  if(readSession())showApp();
}
async function doLogin() {
    if (Date.now() < lockUntil) {
        document.getElementById("login-error").textContent =
            `محظور. انتظر ${Math.ceil((lockUntil - Date.now()) / 1000)} ثانية.`;
        return;
    }

    const password = document.getElementById("login-pw").value;
    const btn = document.querySelector(".login-btn");

    btn.disabled = true;

    try {
        const resp = await fetch("/api/admin-auth", {
            method: "POST",
            credentials: "same-origin",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username: "admin",
                password
            })
        });

        const data = await resp.json();

        if (data.success && data.token) {
            loginAttempts = 0;
            localStorage.setItem(SESSION_KEY, JSON.stringify({
                token: data.token,
                exp: Date.now() + (Number(data.expires_in) || 5184000) * 1000
            }));
            showApp();
            return;
        }

        loginAttempts++;

        const inp = document.getElementById("login-pw");
        inp.classList.add("shake");
        setTimeout(() => inp.classList.remove("shake"), 400);
        inp.value = "";

        if (loginAttempts >= MAX_ATTEMPTS) {
            lockUntil = Date.now() + 60000;
            document.getElementById("login-error").textContent =
                "محظور مؤقتاً لمدة دقيقة.";
        } else {
            document.getElementById("login-error").textContent =
                data.error || "كلمة المرور غير صحيحة.";

            document.getElementById("login-attempts").textContent =
                `محاولات متبقية: ${MAX_ATTEMPTS - loginAttempts}`;
        }
    } catch (e) {
        document.getElementById("login-error").textContent =
            "خطأ في الاتصال. حاول مرة أخرى.";
    } finally {
        btn.disabled = false;
    }
}
async function showApp(){
  document.getElementById('login-screen').style.display='none';
  document.getElementById('admin-app').classList.add('visible');
  initGalleryGrid('new-gallery-grid','new');
  await loadCategories();
  await loadAllProducts();
  loadReviews();
  loadOrders();
  loadPromoCodes();
  /* the push card can only tell the truth once there is an admin token */
  if (typeof window.pushRefresh === 'function') setTimeout(window.pushRefresh, 500);
  /* a notification tap carries ?order=CODE — land on that order */
  setTimeout(() => { try { openOrderFromUrl(); } catch (e) { console.error(e); } }, 400);
  /* the service worker can ask an open tab to jump to an order */
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', ev => {
      const d = ev.data || {};
      if (d.type === 'open-order' && d.order) {
        const list = window.allOrders || [];
        const o = list.find(x => String(x.code || '').toUpperCase() === String(d.order).toUpperCase());
        if (o) { window.switchPanelById && window.switchPanelById('orders'); openOrderDetails(o.id); }
      }
    });
  }
}
function doLogout(){localStorage.removeItem(SESSION_KEY);location.reload();}
/* ══ SIDEBAR ══ */
function toggleSidebar(){var sb=document.getElementById('sidebar'),ov=document.getElementById('sidebar-overlay'),bt=document.getElementById('menu-toggle');var open=!sb.classList.contains('open');sb.classList.toggle('open',open);ov.classList.toggle('show',open);if(bt)bt.setAttribute('aria-expanded',String(open));document.body.style.overflow=open?'':'';}
function closeSidebar(){document.getElementById('sidebar').classList.remove('open');document.getElementById('sidebar-overlay').classList.remove('show');var bt=document.getElementById('menu-toggle');if(bt)bt.setAttribute('aria-expanded','false');}

/* ══ PANELS ══ */
function switchPanel(el){
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
  document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
  el.classList.add('active');
  document.getElementById('panel-'+el.dataset.panel).classList.add('active');
  closeSidebar();
  const p=el.dataset.panel;
  if(p==='manage'||p==='dashboard')loadAllProducts();
  if(p==='categories')loadCategories();
  if(p==='promocodes')loadPromoCodes();
  if(p==='reviews')loadReviews();
  if(p==='orders')loadOrders();
  if(p==='revenue')loadOrders();
  if(p==='files')loadFiles();
  if(p==='settings')loadSettingsPanel();
  if(p==='cms'&&typeof loadCmsPanel==='function')loadCmsPanel();
}
function switchPanelById(id){const el=document.querySelector(`[data-panel="${id}"]`);if(el)switchPanel(el);}


/* ══ FAILURE STATE ══ a table that cannot load must say so and offer a retry,
   instead of sitting on "جارٍ التحميل..." forever */
function clearPanelError(panelId){
  const p=document.getElementById('panel-'+panelId);
  const b=p&&p.querySelector('.panel-error');
  if(b)b.remove();
}

/* a table that failed must not keep its spinner: replace the rows themselves */
function failTableRows(tbodyId,retryFn,message){
  const tb=document.getElementById(tbodyId);
  if(!tb)return;
  const cols=tb.closest('table')?tb.closest('table').querySelectorAll('thead th').length:1;
  tb.innerHTML='<tr><td colspan="'+Math.max(1,cols)+'"><div class="empty-state" style="color:#fca5a5">'+
    'تعذّر تحميل البيانات — '+htmlEsc(message||'حاول تاني')+
    ' <button class="btn btn-ghost btn-sm" data-ev="click" data-fn="'+retryFn+'" style="margin-right:8px">إعادة المحاولة</button>'+
    '</div></td></tr>';
}

function showPanelError(panelId,retryFn,message){
  const panel=document.getElementById('panel-'+panelId);
  if(!panel)return;
  clearPanelError(panelId);
  const box=document.createElement('div');
  box.className='panel-error';
  box.style.cssText='background:rgba(220,38,38,.12);border:1px solid #dc2626;color:#fca5a5;padding:12px 16px;border-radius:10px;margin-bottom:16px;display:flex;gap:12px;align-items:center;justify-content:space-between;font-weight:700;font-size:.85rem';
  const txt=document.createElement('span');
  txt.textContent='تعذّر التحميل: '+(message||'حاول تاني');
  const btn=document.createElement('button');
  btn.className='btn btn-ghost btn-sm';
  btn.textContent='إعادة المحاولة';
  btn.onclick=function(){clearPanelError(panelId);if(typeof window[retryFn]==='function')window[retryFn]();};
  box.appendChild(txt);box.appendChild(btn);
  panel.insertBefore(box,panel.firstChild);
}

/* ══ TOAST ══ */
function toast(msg,type='success'){
  const icons={success:'check-circle',error:'times-circle',info:'info-circle'};
  const div=document.createElement('div');
  div.className=`toast ${type}`;
  div.innerHTML=`<i class="fas fa-${icons[type]} ${type}"></i><span>${msg}</span>`;
  document.getElementById('toast-container').appendChild(div);
  setTimeout(()=>div.remove(),4000);
}

/* ══ API ══ */
async function api(method,path,body){
  const session=readSession();
  const token=session?session.token:'';
  const opts={method,credentials:'same-origin',headers:{'Content-Type':'application/json','x-admin-token':token}};
  if(body)opts.body=JSON.stringify(body);
  console.log('[api] →', method, path, body||'');
  try{
    const res=await fetch(path,opts);
    console.log('[api] ← status', res.status, path);
    if(res.status===401){
      showLogin('انتهت الجلسة. برجاء تسجيل الدخول من جديد.');
      return {success:false,error:'انتهت الجلسة. برجاء تسجيل الدخول من جديد.'};
    }
    const json=await res.json();
    console.log('[api] ← body', path, json);
    return json;
  }catch(err){
    console.error('[api] ✗ network error', method, path, err);
    throw err;
  }
}

/* ══ STATE ══ */
var allProducts=[],filteredProducts=[],allCategories=[],allReviews=[],allOrders=[];
let currentFilter='all',currentPage=1;
const PER_PAGE=10;
let editingProductId=null,deletingProductId=null,deletingCatId=null,deletingRevId=null;

/* ══ GALLERY SYSTEM ══ */
// galleryData[contextId] = array of 4 slots: {url:string|null, uploading:bool}
// mainIndex[contextId] = 0..3
const galleryData={};
const mainIndex={};

function initGalleryGrid(containerId, contextId, existingGallery=[], existingMainIndex=0){
  galleryData[contextId]=Array(4).fill(null).map((_,i)=>({url: existingGallery[i]||null, uploading:false}));
  mainIndex[contextId]=existingMainIndex||0;
  renderGalleryGrid(containerId,contextId);
}

function renderGalleryGrid(containerId, contextId){
  const container=document.getElementById(containerId);
  if(!container)return;
  container.innerHTML='';
  for(let i=0;i<4;i++){
    const slot=galleryData[contextId][i];
    const isMain=mainIndex[contextId]===i&&slot&&slot.url;
    const div=document.createElement('div');
    div.className='gallery-slot'+(isMain?' is-main':'');
    div.dataset.slot=i;

    if(slot&&slot.uploading){
      div.innerHTML=`<div class="slot-placeholder"><i class="fas fa-spinner fa-spin" style="color:var(--gold)"></i><span>جارٍ الرفع...</span></div><div class="gallery-slot .slot-num">${i+1}</div><div class="upload-progress-bar" id="gpb-${contextId}-${i}" style="width:0%"></div>`;
    } else if(slot&&slot.url){
      div.innerHTML=`
        <img src="${htmlEsc(slot.url)}" alt="صورة ${i+1}">
        <div class="slot-num">${isMain?'رئيسية':i+1}</div>
        <button class="remove-img" data-ev="click" data-fn="removeGallerySlot" data-args='[${JSON.stringify(htmlEsc(containerId))},${JSON.stringify(htmlEsc(contextId))},${i}]' title="حذف"><i class="fas fa-times"></i></button>
        <button class="set-main-btn" data-ev="click" data-fn="setMainImage" data-args='[${JSON.stringify(htmlEsc(containerId))},${JSON.stringify(htmlEsc(contextId))},${i}]'>${isMain?'✓ رئيسية':'تعيين رئيسية'}</button>
      `;
    } else {
      div.innerHTML=`
        <input type="file" accept="image/*" data-ev="change" data-fn="handleGalleryUpload" data-args='[{"event":true},${JSON.stringify(containerId)},${JSON.stringify(contextId)},${i}]'>
        <div class="slot-placeholder"><i class="fas fa-plus"></i><span>صورة ${i+1}</span></div>
        <div class="slot-num">${i+1}</div>
      `;
    }
    container.appendChild(div);
  }
}

async function handleGalleryUpload(event, containerId, contextId, slotIndex){
  const file=event.target.files[0];if(!file)return;
  galleryData[contextId][slotIndex]={url:null,uploading:true};
  renderGalleryGrid(containerId,contextId);

  const base64=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file);});
  try{
   const result=await api('POST','/api/upload',{data:base64,fileName:file.name});

    if(!result.success)throw new Error(result.error);
    galleryData[contextId][slotIndex]={url:result.url,uploading:false};
    // Auto-set first uploaded image as main
    const hasMain=galleryData[contextId].some((s,i)=>s&&s.url&&i===mainIndex[contextId]);
    if(!hasMain)mainIndex[contextId]=slotIndex;
    renderGalleryGrid(containerId,contextId);
    toast('✓ تم رفع الصورة','success');
  }catch(err){
    galleryData[contextId][slotIndex]={url:null,uploading:false};
    renderGalleryGrid(containerId,contextId);
    toast('فشل رفع الصورة: '+err.message,'error');
  }
}

function removeGallerySlot(containerId, contextId, slotIndex){
  galleryData[contextId][slotIndex]={url:null,uploading:false};
  if(mainIndex[contextId]===slotIndex){
    // Find next available
    const next=galleryData[contextId].findIndex((s,i)=>i!==slotIndex&&s&&s.url);
    mainIndex[contextId]=next>=0?next:0;
  }
  renderGalleryGrid(containerId,contextId);
}

function setMainImage(containerId, contextId, slotIndex){
  mainIndex[contextId]=slotIndex;
  renderGalleryGrid(containerId,contextId);
}

function getGalleryUrls(contextId){
  return galleryData[contextId].map(s=>s&&s.url?s.url:null).filter(Boolean);
}

function getMainImageUrl(contextId){
  const idx=mainIndex[contextId]||0;
  const slot=galleryData[contextId][idx];
  if(slot&&slot.url)return slot.url;
  // fallback to first available
  const first=galleryData[contextId].find(s=>s&&s.url);
  return first?first.url:null;
}

/* ══ CATEGORIES ══ */
async function loadCategories(){
  clearPanelError('categories');
  try{
   const data=await api('GET','/api/categories');

    if(!data.success)throw new Error(data.error);
    allCategories=data.categories||[];
    renderCategoriesTable();
    populateCategorySelects();
    updateStats();
  }catch(err){failTableRows('categories-table-body','loadCategories',err.message);
    showPanelError('categories','loadCategories',err.message);toast('فشل تحميل الفئات: '+err.message,'error');}
}

function renderCategoriesTable(){
  const tbody=document.getElementById('categories-table-body');
  if(!allCategories.length){tbody.innerHTML='<tr><td colspan="4"><div class="empty-state"><i class="fas fa-tags"></i>لا توجد فئات</div></td></tr>';return;}
  tbody.innerHTML=allCategories.map(cat=>{
    const count=allProducts.filter(p=>p.type===cat.slug).length;
    return `<tr>
      <td><strong>${htmlEsc(cat.name)}</strong></td>
      <td><code style="background:var(--surface);padding:2px 8px;border-radius:6px;font-size:.8rem">${htmlEsc(cat.slug)}</code></td>
      <td><span class="badge" style="background:rgba(234,179,8,.1);color:var(--gold)">${count} منتج</span></td>
      <td><div class="actions-col"><button class="btn btn-red btn-sm" data-ev="click" data-fn="openDeleteCatModal" data-args='[${JSON.stringify(htmlEsc(cat.id))},${JSON.stringify(htmlEsc(cat.name))}]'><i class="fas fa-trash"></i> حذف</button></div></td>
    </tr>`;
  }).join('');
}

function populateCategorySelects(){
  ['f-type','edit-type'].forEach(id=>{
    const sel=document.getElementById(id);if(!sel)return;
    const current=sel.value;
    sel.innerHTML=id==='f-type'?'<option value="">— اختر الفئة —</option>':'';
    allCategories.forEach(cat=>{
      const opt=document.createElement('option');
      opt.value=cat.slug;opt.textContent=cat.name;
      sel.appendChild(opt);
    });
    if(current)sel.value=current;
  });
  const tabs=document.getElementById('manage-filter-tabs');
  if(tabs){
    tabs.innerHTML=`<button class="filter-tab active" data-ev="click" data-fn="applyFilter" data-args='["all",{"self":true}]'>الكل</button>`;
    allCategories.forEach(cat=>{
      const btn=document.createElement('button');
      btn.className='filter-tab';btn.textContent=cat.name;
      btn.onclick=function(){applyFilter(cat.slug,this);};
      tabs.appendChild(btn);
    });
  }
}

async function submitAddCategory(){
  const name=document.getElementById('cat-name').value.trim();
  let slug=document.getElementById('cat-slug').value.trim().toLowerCase().replace(/\s+/g,'-');
  document.getElementById('err-cat-name').textContent='';document.getElementById('err-cat-slug').textContent='';
  let ok=true;
  if(!name){document.getElementById('err-cat-name').textContent='الاسم مطلوب';ok=false;}
  if(!slug){document.getElementById('err-cat-slug').textContent='المعرف مطلوب';ok=false;}
  if(allCategories.find(c=>c.slug===slug)){document.getElementById('err-cat-slug').textContent='هذا المعرف موجود بالفعل';ok=false;}
  if(!ok)return;
  const btn=document.getElementById('btn-cat-submit');
  btn.disabled=true;btn.innerHTML='<i class="fas fa-spinner fa-spin"></i>';
  try{
    const data=await api('POST','/api/categories',{name,slug});

    if(!data.success)throw new Error(data.error);
    document.getElementById('cat-name').value='';document.getElementById('cat-slug').value='';
    delete document.getElementById('cat-slug').dataset.manual;
    await loadCategories();toast('✓ تم إضافة الفئة','success');
  }catch(err){toast('خطأ: '+err.message,'error');}
  finally{btn.disabled=false;btn.innerHTML='<i class="fas fa-save"></i> إضافة الفئة';}
}

let deletingCatSlug=null;
function openDeleteCatModal(id,name){deletingCatId=id;document.getElementById('delete-cat-name').textContent=name;document.getElementById('delete-cat-modal').style.display='';}
function closeDeleteCatModal(e){if(e&&e.target!==document.querySelector('#delete-cat-modal .modal-overlay'))return;document.getElementById('delete-cat-modal').style.display='none';deletingCatId=null;}
async function confirmDeleteCat(){
  const btn=document.getElementById('btn-delete-cat-confirm');
  btn.disabled=true;btn.innerHTML='<i class="fas fa-spinner fa-spin"></i>';
  try{
    const catObj=allCategories.find(c=>c.id===deletingCatId||c.slug===deletingCatId);
    if(!catObj)throw new Error('الفئة غير موجودة');
    const data=await api('DELETE',`/api/categories?id=${catObj.id}`);

    if(!data.success)throw new Error(data.error);
    document.getElementById('delete-cat-modal').style.display='none';deletingCatId=null;
    await loadCategories();toast('✓ تم حذف الفئة','success');
  }catch(err){toast('خطأ: '+err.message,'error');}
  finally{btn.disabled=false;btn.innerHTML='<i class="fas fa-trash"></i> حذف الفئة';}
}

/* ══ REVIEWS ══ */
async function loadReviews(){
  clearPanelError('reviews');
  try{
   const data=await api('GET','/api/reviews');

    allReviews=data.reviews||[];
  }catch(err){
    const box=document.getElementById('reviews-container');
    if(box)box.innerHTML='<div class="empty-state">مقدرناش نجيب الآراء — '+htmlEsc(err.message)+'</div>';
    showPanelError('reviews','loadReviews',err.message);
    updateStats();
    return;
  }
  renderReviews();updateStats();
}
function renderReviews(){
  const container=document.getElementById('reviews-container');
  if(!allReviews.length){container.innerHTML='<div class="empty-state"><i class="fas fa-star"></i>لا توجد آراء بعد.</div>';return;}
  container.innerHTML=`<div class="reviews-grid">${allReviews.map(r=>`
    <div class="review-admin-card">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px">
        <div class="review-avatar">${htmlEsc(r.name.charAt(0))}</div>
        <div><div class="reviewer-name">${htmlEsc(r.name)}</div><div class="stars">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</div></div>
      </div>
      <p class="review-text">"${htmlEsc(r.text)}"</p>
      <div class="review-actions">
        ${r.is_visible
          ? `<button class="btn btn-ghost btn-sm" data-ev="click" data-fn="toggleReviewVisibility" data-args='[${JSON.stringify(htmlEsc(r.id))},false]'><i class="fas fa-eye-slash"></i> إخفاء</button>`
          : `<button class="btn btn-gold btn-sm" data-ev="click" data-fn="toggleReviewVisibility" data-args='[${JSON.stringify(htmlEsc(r.id))},true]'><i class="fas fa-check"></i> موافقة</button>`}
        <button class="btn btn-red btn-sm" data-ev="click" data-fn="openDeleteRevModal" data-args='[${JSON.stringify(htmlEsc(r.id))}]'><i class="fas fa-trash"></i> حذف</button>
      </div>
    </div>`).join('')}</div>`;
}
async function submitAddReview(){
  const name=document.getElementById('rev-name').value.trim();
  const text=document.getElementById('rev-text').value.trim();
  const rating=document.querySelector('input[name="rating"]:checked')?.value;
  document.getElementById('err-rev-name').textContent='';document.getElementById('err-rev-text').textContent='';document.getElementById('err-rev-rating').textContent='';
  let ok=true;
  if(!name){document.getElementById('err-rev-name').textContent='الاسم مطلوب';ok=false;}
  if(!text){document.getElementById('err-rev-text').textContent='نص الرأي مطلوب';ok=false;}
  if(!rating){document.getElementById('err-rev-rating').textContent='اختر التقييم';ok=false;}
  if(!ok)return;
  const btn=document.getElementById('btn-rev-submit');
  if(btn){btn.disabled=true;btn.innerHTML='<i class="fas fa-spinner fa-spin"></i>';}
  try{
    const data=await api('POST','/api/reviews',{name,text,rating:parseInt(rating)});

    if(!data.success)throw new Error(data.error);
    resetReviewForm();await loadReviews();toast('✓ تم إضافة الرأي','success');
  }catch(err){toast('خطأ: '+err.message,'error');}
  finally{if(btn){btn.disabled=false;btn.innerHTML='<i class="fas fa-save"></i> إضافة الرأي';}}
}
function resetReviewForm(){document.getElementById('rev-name').value='';document.getElementById('rev-text').value='';document.querySelectorAll('input[name="rating"]').forEach(r=>r.checked=false);}
async function toggleReviewVisibility(id, visible){
  try{
    const data=await api('PATCH','/api/reviews?id='+encodeURIComponent(id),{is_visible:visible});
    if(!data.success)throw new Error(data.error);
    toast(visible?'✓ الرأي بقى ظاهر على الموقع':'✓ الرأي اتخفي من الموقع','success');
    await loadReviews();
  }catch(err){toast('خطأ: '+err.message,'error');}
}
function openDeleteRevModal(id){deletingRevId=id;document.getElementById('delete-rev-modal').style.display='';}
function closeDeleteRevModal(e){if(e&&e.target!==document.querySelector('#delete-rev-modal .modal-overlay'))return;document.getElementById('delete-rev-modal').style.display='none';deletingRevId=null;}
async function confirmDeleteRev(){
  const btn=document.getElementById('btn-delete-rev-confirm');
  btn.disabled=true;btn.innerHTML='<i class="fas fa-spinner fa-spin"></i>';
  try{
    const data=await api('DELETE',`/api/reviews?id=${deletingRevId}`);

    if(!data.success)throw new Error(data.error);
    document.getElementById('delete-rev-modal').style.display='none';deletingRevId=null;
    await loadReviews();toast('✓ تم حذف الرأي','success');
  }catch(err){toast('خطأ: '+err.message,'error');}
  finally{btn.disabled=false;btn.innerHTML='<i class="fas fa-trash"></i> حذف نهائياً';}
}

async function loadAllProducts(){
  clearPanelError('manage');
  console.log('[loadAllProducts] → GET /api/products');
  try{
   const data=await api('GET','/api/products');
    console.log('[loadAllProducts] ← response:', data);
    if(!data.success)throw new Error(data.error);
    allProducts=data.products||[];
    updateStats();applyFilterAndSearch();renderRecentTable();renderCategoriesTable();renderSalesSummary();
  }catch(err){
    console.error('[loadAllProducts] ✗ error:', err);
    failTableRows('products-table-body','loadAllProducts',err.message);
    showPanelError('manage','loadAllProducts',err.message);
    toast('فشل تحميل المنتجات: '+err.message,'error');
  }
}

var salesFilterMode = 'all'; // 'delivered' or 'all'

function setSalesFilterMode(mode) {
  /* the button state must match the default the panel opens with */
  salesFilterMode = mode;
  const btnDelivered = document.getElementById('btn-calc-delivered');
  const btnAll = document.getElementById('btn-calc-all');
  if (btnDelivered && btnAll) {
    if (mode === 'delivered') {
      btnDelivered.className = 'btn btn-sm btn-gold';
      btnAll.className = 'btn btn-sm btn-ghost';
    } else {
      btnDelivered.className = 'btn btn-sm btn-ghost';
      btnAll.className = 'btn btn-sm btn-gold';
    }
  }
  renderSalesSummary();
}

function calculateOrderFinancials(o) {
  const subtotal = Number(o.subtotal || 0);
  const shipping = Number(o.shipping_cost || 0);
  const total = Number(o.total || 0);
  const discount = Math.max(0, (subtotal + shipping) - total);
  const netRevenue = Math.max(0, total - shipping);

  let items = o.items || o.order_items || [];
  if (typeof items === 'string') {
    try { items = JSON.parse(items); } catch(e) { items = []; }
  }

  let totalCost = 0;
  if (Array.isArray(items)) {
    items.forEach(it => {
      const qty = Number(it.quantity || it.qty || 1);
      const match = allProducts.find(p => p.id === it.id || p.id === it.product_id || (p.name && it.name && p.name.trim().toLowerCase() === it.name.trim().toLowerCase()));
      const cost = Number(it.cost_price || (match ? match.cost_price : 0)) || 0;
      totalCost += cost * qty;
    });
  }

  const profit = Math.round(netRevenue - totalCost);
  return { subtotal, shipping, total, discount, netRevenue, totalCost, profit, items };
}

function updateStats(){
  document.getElementById('stat-total').textContent = (allProducts || []).length;
  document.getElementById('stat-cats').textContent = (allCategories || []).length;
  document.getElementById('stat-reviews').textContent = (allReviews || []).length;
  document.getElementById('stat-orders').textContent = (allOrders || []).length;

  // Calculate total revenue and profit across valid orders
  const validOrders = (allOrders || []).filter(o => o.status !== 'cancelled');
  let dashRevenue = 0;
  let dashProfit = 0;

  validOrders.forEach(o => {
    const fin = calculateOrderFinancials(o);
    dashRevenue += fin.netRevenue;
    dashProfit += fin.profit;
  });

  const revEl = document.getElementById('stat-revenue');
  const profEl = document.getElementById('stat-profit');
  if (revEl) revEl.textContent = dashRevenue.toLocaleString('en-US') + ' ج.م';
  if (profEl) profEl.textContent = dashProfit.toLocaleString('en-US') + ' ج.م';
}

function renderRecentTable(){
  const recent=allProducts.slice(0,5);
  const body=document.getElementById('recent-table-body');
  if(!recent.length){body.innerHTML='<div class="empty-state"><i class="fas fa-tshirt"></i>لا توجد منتجات</div>';return;}
  body.innerHTML=`<div class="table-responsive"><table style="width:100%">
    <thead><tr><th>الصور</th><th>الاسم</th><th>الفئة</th><th>السعر</th><th>الخصم</th></tr></thead>
    <tbody>${recent.map(p=>`<tr>
      <td>${buildThumbsHtml(p)}</td>
      <td>
      <div class="prod-name">
        ${htmlEsc(p.name)}
        ${p.is_out_of_stock ? '<span class="badge" style="background:#dc2626;color:#fff;font-size:10px;margin-right:6px;font-weight:700;padding:2px 6px;border-radius:4px">نفد المخزون</span>' : ''}
      </div>
    </td>
      <td>${badgeHTML(p.type)}</td>
      <td class="price-col">${htmlEsc(String(p.price))} ج.م</td>
      <td class="discount-col">${discountLabel(p)}</td>
    </tr>`).join('')}</tbody></table></div>`;
}

function buildThumbsHtml(p){
  const gallery=Array.isArray(p.gallery)&&p.gallery.length?p.gallery:[];
  const mainImg=p.image_url||gallery[0]||null;
  if(!mainImg)return`<div class="prod-thumb" style="display:flex;align-items:center;justify-content:center;color:var(--muted)"><i class="fas fa-image"></i></div>`;
  const extra=gallery.length>1?`<span style="font-size:.65rem;color:var(--muted);display:block;margin-top:2px">+${gallery.length} صور</span>`:'';
  return`<div style="display:flex;flex-direction:column;align-items:center"><img class="prod-thumb" src="${htmlEsc(mainImg)}" onerror="this.src='https://placehold.co/46x46/111/eab308?text=?'">
    ${extra}</div>`;
}

function applyFilter(type,el){currentFilter=type;currentPage=1;document.querySelectorAll('.filter-tab').forEach(b=>b.classList.remove('active'));if(el)el.classList.add('active');applyFilterAndSearch();}
function handleSearch(){currentPage=1;applyFilterAndSearch();}
function applyFilterAndSearch(){
  const q=(document.getElementById('search-input')?.value||'').trim().toLowerCase();
  filteredProducts=allProducts.filter(p=>{
    const matchType=currentFilter==='all'||p.type===currentFilter;
    const matchQ=!q||p.name.toLowerCase().includes(q);
    return matchType&&matchQ;
  });
  renderProductsTable();
}

function renderProductsCards(page){
  const box=document.getElementById('products-cards');
  if(!box)return;
  if(!page.length){box.innerHTML='<div class="empty-state">لا توجد منتجات</div>';return;}
  box.innerHTML=page.map(p=>`
    <div class="prod-card">
      <img src="${htmlEsc((p.images&&p.images[0])||p.image||'')}" alt="" onerror="this.style.visibility='hidden'">
      <div class="prod-meta">
        <b>${htmlEsc(p.name)}</b>
        <span>${htmlEsc(String(p.type||''))} · ${htmlEsc(String(p.price))} ج.م${p.is_out_of_stock?' · <span style="color:#ef4444;font-weight:800">نفد</span>':''}</span>
        <div class="prod-actions">
          <button class="btn btn-sm ${p.is_out_of_stock?'btn-red':'btn-ghost'}" data-ev="click" data-fn="quickToggleOos" data-args='[${JSON.stringify(htmlEsc(p.id))}]'>${p.is_out_of_stock?'متاح؟':'نفد؟'}</button>
          <button class="btn btn-blue btn-sm" data-ev="click" data-fn="openEditModal" data-args='[${JSON.stringify(htmlEsc(p.id))}]'><i class="fas fa-edit"></i> تعديل</button>
          <button class="btn btn-red btn-sm" data-ev="click" data-fn="openDeleteModal" data-args='[${JSON.stringify(htmlEsc(p.id))}]'><i class="fas fa-trash"></i></button>
        </div>
      </div>
    </div>`).join('');
}

function renderProductsTable(){
  const tbody=document.getElementById('products-table-body');
  if(!filteredProducts.length){tbody.innerHTML=`<tr><td colspan="6"><div class="empty-state"><i class="fas fa-tshirt"></i>لا توجد منتجات</div></td></tr>`;renderProductsCards([]);updatePagination();return;}
  const start=(currentPage-1)*PER_PAGE;
  const page=filteredProducts.slice(start,start+PER_PAGE);
  renderProductsCards(page);
  tbody.innerHTML=page.map(p=>`<tr>
    <td>${buildThumbsHtml(p)}</td>
    <td>
      <div class="prod-name">
        ${htmlEsc(p.name)}
        ${p.is_out_of_stock ? '<span class="badge" style="background:#dc2626;color:#fff;font-size:10px;margin-right:6px;font-weight:700;padding:2px 6px;border-radius:4px">نفد المخزون</span>' : ''}
      </div>
    </td>
    <td>${badgeHTML(p.type)}</td>
    <td class="price-col">${htmlEsc(String(p.price))} ج.م</td>
    <td class="discount-col">${discountLabel(p)}</td>
    <td style="white-space:nowrap"><div class="actions-col" style="display:flex;align-items:center;gap:6px">
      <button class="btn btn-sm ${p.is_out_of_stock ? 'btn-red' : 'btn-ghost'}" 
              data-ev="click" data-fn="quickToggleOos" data-args='[${JSON.stringify(htmlEsc(p.id))}]' 
              id="oos-btn-${htmlEsc(p.id)}"
              title="تبديل حالة التوفر"
              style="${p.is_out_of_stock ? 'background:#dc2626;color:#fff;border-color:#dc2626;' : 'border:1px solid var(--border);color:var(--text);'}font-weight:700;padding:6px 10px;font-size:12px">
        <i class="fas ${p.is_out_of_stock ? 'fa-ban' : 'fa-box-open'}"></i>
        ${p.is_out_of_stock ? 'سولد أوت (نفد)' : 'متاح (متوفر)'}
      </button>
      <button class="btn btn-blue btn-sm" data-ev="click" data-fn="openEditModal" data-args='[${JSON.stringify(htmlEsc(p.id))}]'><i class="fas fa-edit"></i> تعديل</button>
      <button class="btn btn-red btn-sm" data-ev="click" data-fn="openDeleteModal" data-args='[${JSON.stringify(htmlEsc(p.id))}]'><i class="fas fa-trash"></i> حذف</button>
    </div></td>
  </tr>`).join('');
  updatePagination();
}

function discountLabel(p){
  if(!p.discount_type||p.discount_type==='none')return'<span style="color:var(--muted)">—</span>';
  if(p.discount_type==='amount')return`- ${p.discount_value} ج.م`;
  if(p.discount_type==='percent')return`- ${p.discount_value}%`;
  return'—';
}

function esc(s){return String(s).replace(/`/g,'\\`').replace(/\$/g,'\\$');}
/* HTML-safe escaping for untrusted data injected via innerHTML */
function htmlEsc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#x27;');}

/* ══ SIZES / COLORS ══ */
function parseSizes(str){return(str||'').split(',').map(s=>s.trim()).filter(Boolean);}
function toggleSize(id, val) {
  const inp = document.getElementById(id);
  let current = inp.value.split(',').map(s=>s.trim()).filter(Boolean);
  const idx = current.indexOf(val);
  if (idx > -1) {
    current.splice(idx, 1);
  } else {
    current.push(val);
  }
  inp.value = current.join(',');
}
function addColorRow(containerId,name='',hex='#000000'){
  const c=document.getElementById(containerId);
  const row=document.createElement('div');
  row.className='color-row';
  row.style.cssText='display:flex;gap:8px;align-items:center;margin-bottom:8px';
  row.innerHTML=`
    <input type="text" class="color-name" placeholder="اسم اللون" value="${esc(name)}" style="flex:1;background:var(--surface);border:1px solid var(--border);border-radius:8px;color:var(--text);font-family:'Alexandria',sans-serif;padding:8px 12px">
    <input type="color" class="color-hex" value="${esc(hex)}" style="width:44px;height:38px;padding:2px;border-radius:8px;border:1px solid var(--border);background:var(--surface)">
    <button type="button" class="btn btn-red btn-sm" data-ev="click" data-fn="__remove"><i class="fas fa-times"></i></button>`;
  c.appendChild(row);
}
function getColorsFromContainer(containerId){
  const rows=document.querySelectorAll('#'+containerId+' .color-row');
  const colors=[];
  rows.forEach(r=>{const name=r.querySelector('.color-name').value.trim();const hex=r.querySelector('.color-hex').value;if(name)colors.push({name,hex});});
  return colors;
}
function setColorsInContainer(containerId,colors){document.getElementById(containerId).innerHTML='';(colors||[]).forEach(c=>addColorRow(containerId,c.name,c.hex));}

function badgeHTML(type){
  const cat=allCategories.find(c=>c.slug===type||c.id===type);
  const name=cat?cat.name:type;
  return`<span class="badge badge-custom">${htmlEsc(name)}</span>`;
}

function updatePagination(){
  const total=filteredProducts.length,pages=Math.ceil(total/PER_PAGE);
  const start=Math.min((currentPage-1)*PER_PAGE+1,total),end=Math.min(currentPage*PER_PAGE,total);
  document.getElementById('page-info').textContent=total?`عرض ${start}–${end} من ${total}`:'';
  const btns=document.getElementById('page-btns');btns.innerHTML='';
  const prev=Object.assign(document.createElement('button'),{className:'page-btn',innerHTML:'<i class="fas fa-chevron-right"></i>',disabled:currentPage===1});
  prev.onclick=()=>{currentPage--;renderProductsTable();};btns.appendChild(prev);
  let s=Math.max(1,currentPage-2),e=Math.min(pages,s+4);
  if(e-s<4)s=Math.max(1,e-4);
  for(let i=s;i<=e;i++){const b=Object.assign(document.createElement('button'),{className:'page-btn'+(i===currentPage?' active':''),textContent:i});b.onclick=()=>{currentPage=i;renderProductsTable();};btns.appendChild(b);}
  const next=Object.assign(document.createElement('button'),{className:'page-btn',innerHTML:'<i class="fas fa-chevron-left"></i>',disabled:currentPage===pages||!pages});
  next.onclick=()=>{currentPage++;renderProductsTable();};btns.appendChild(next);
}

document.getElementById('f-discount-type').addEventListener('change',function(){
  const v=document.getElementById('f-discount-value');
  v.style.display=this.value==='none'?'none':'block';
  if(this.value==='none')v.value='';
});

/* ══ ADD PRODUCT ══ */
function validateAddForm(){
  let ok=true;
  ['err-name','err-type','err-price'].forEach(id=>document.getElementById(id).textContent='');
  const name=document.getElementById('f-name').value.trim();
  const type=document.getElementById('f-type').value;
  const price=document.getElementById('f-price').value;
  if(!name){document.getElementById('err-name').textContent='الاسم مطلوب';document.getElementById('f-name').classList.add('error');ok=false;}
  else document.getElementById('f-name').classList.remove('error');
  if(!type){document.getElementById('err-type').textContent='اختر الفئة';ok=false;}
  if(!price||parseInt(price)<1){document.getElementById('err-price').textContent='سعر غير صحيح';document.getElementById('f-price').classList.add('error');ok=false;}
  else document.getElementById('f-price').classList.remove('error');
  return ok;
}

async function submitAddProduct(){
  if(!validateAddForm())return;
  const btn=document.getElementById('btn-add-submit');
  btn.disabled=true;btn.innerHTML='<i class="fas fa-spinner fa-spin"></i> جارٍ الحفظ...';
  const discountType=document.getElementById('f-discount-type').value;
  const discountValue=discountType!=='none'?parseFloat(document.getElementById('f-discount-value').value||0):0;
  const gallery=getGalleryUrls('new');
  const mainImgUrl=getMainImageUrl('new');
  const mIdx=mainIndex['new']||0;
  const payload={
    name:document.getElementById('f-name').value.trim(),
    type:document.getElementById('f-type').value,
    price:parseInt(document.getElementById('f-price').value),
    cost_price:parseInt(document.getElementById('f-cost-price').value||0),
    description:document.getElementById('f-desc')?document.getElementById('f-desc').value.trim():null,
    image_url:mainImgUrl||null,
    discount_type:discountType,
    discount_value:discountValue,
    colors:getColorsFromContainer('f-colors-builder'),
    gallery:gallery,
    main_image_index:mIdx
  };
  const stockVal=document.getElementById('f-stock')?document.getElementById('f-stock').value.trim():'';
  if(stockVal!=='')payload.stock_qty=Math.max(0,parseInt(stockVal)||0);
  console.log('[submitAddProduct] → POST /api/products payload:', payload);
  try{
   const data=await api('POST','/api/products',payload);

    console.log('[submitAddProduct] ← response:', data);
    if(!data.success)throw new Error(data.error);
    toast('✓ تم إضافة المنتج بنجاح','success');
    resetAddForm();await loadAllProducts();
  }catch(err){
    console.error('[submitAddProduct] ✗ error:', err);
    toast('خطأ: '+err.message,'error');
  }
  finally{btn.disabled=false;btn.innerHTML='<i class="fas fa-save"></i> حفظ المنتج';}
}

function resetAddForm(){
  ['f-name','f-price','f-cost-price','f-discount-value'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('f-type').value='';
  document.getElementById('f-discount-type').value='none';
  document.getElementById('f-discount-value').style.display='none';
  document.getElementById('f-colors-builder').innerHTML='';
  ['err-name','err-type','err-price'].forEach(id=>document.getElementById(id).textContent='');
  initGalleryGrid('new-gallery-grid','new');
}

function updateOosVisual(checked) {
  const track = document.getElementById('edit-oos-track');
  const thumb = document.getElementById('edit-oos-thumb');
  if (!track || !thumb) return;
  if (checked) {
    track.style.background = '#dc2626';
    thumb.style.transform = 'translateX(22px)';
  } else {
    track.style.background = 'var(--border)';
    thumb.style.transform = 'translateX(0px)';
  }
}

/* a saved session opens the panel straight away — no password screen */
document.addEventListener('DOMContentLoaded', () => { try { checkAuth(); } catch (e) { console.error('[auth]', e); } });

// Bind OOS checkbox change
document.addEventListener('DOMContentLoaded', () => {
  const oosCheckbox = document.getElementById('edit-out-of-stock');
  if (oosCheckbox) {
    oosCheckbox.addEventListener('change', function() {
      updateOosVisual(this.checked);
    });
  }
});

/* ══ EDIT PRODUCT ══ */
function openEditModal(id){
  const p=allProducts.find(x=>x.id===id);if(!p)return;
  editingProductId=id;
  document.getElementById('edit-name').value=p.name;
  document.getElementById('edit-type').value=p.type;
  document.getElementById('edit-price').value=p.price;
  document.getElementById('edit-cost-price').value=p.cost_price||0;
  document.getElementById('edit-discount-type').value=p.discount_type||'none';
  document.getElementById('edit-discount-value').value=p.discount_value||'';
  setColorsInContainer('edit-colors-builder',p.colors||[]);

  const stockBox = document.getElementById('edit-stock');
  if (stockBox) stockBox.value = (p.stock_qty === null || p.stock_qty === undefined) ? '' : p.stock_qty;

  // Out of stock state
  const oosCheckbox = document.getElementById('edit-out-of-stock');
  if (oosCheckbox) {
    oosCheckbox.checked = !!p.is_out_of_stock;
    updateOosVisual(oosCheckbox.checked);
  }

  // Build existing gallery
  const existingGallery=Array.isArray(p.gallery)&&p.gallery.length?p.gallery:(p.image_url?[p.image_url]:[]);
  initGalleryGrid('edit-gallery-grid','edit',existingGallery,p.main_image_index||0);

  document.getElementById('edit-modal').style.display='';
}
function closeEditModal(e){if(e&&e.target!==document.querySelector('#edit-modal .modal-overlay'))return;document.getElementById('edit-modal').style.display='none';editingProductId=null;}

async function submitEditProduct(){
  const name=document.getElementById('edit-name').value.trim();
  const price=document.getElementById('edit-price').value;
  const cost_price=document.getElementById('edit-cost-price').value;
  const discountType=document.getElementById('edit-discount-type').value;
  const discountValue=discountType!=='none'?parseFloat(document.getElementById('edit-discount-value').value||0):0;
  document.getElementById('edit-err-name').textContent='';document.getElementById('edit-err-price').textContent='';
  let ok=true;
  if(!name){document.getElementById('edit-err-name').textContent='الاسم مطلوب';ok=false;}
  if(!price||parseInt(price)<1){document.getElementById('edit-err-price').textContent='سعر غير صحيح';ok=false;}
  if(!ok)return;
  const btn=document.getElementById('btn-edit-submit');
  btn.disabled=true;btn.innerHTML='<i class="fas fa-spinner fa-spin"></i>';
  const gallery=getGalleryUrls('edit');
  const mainImgUrl=getMainImageUrl('edit');
  const mIdx=mainIndex['edit']||0;
  const isOutOfStock = document.getElementById('edit-out-of-stock') ? document.getElementById('edit-out-of-stock').checked : false;
  const payload={
    name,type:document.getElementById('edit-type').value,
    price:parseInt(price),
    cost_price:parseInt(cost_price||0),
    image_url:mainImgUrl,
    discount_type:discountType,discount_value:discountValue,
    colors:getColorsFromContainer('edit-colors-builder'),
    gallery:gallery,
    main_image_index:mIdx,
    is_out_of_stock:isOutOfStock
  };
  const stockEdit=document.getElementById('edit-stock')?document.getElementById('edit-stock').value.trim():'';
  if(stockEdit!=='')payload.stock_qty=Math.max(0,parseInt(stockEdit)||0);
  console.log('[submitEditProduct] → PUT /api/products/'+editingProductId+' payload:', payload);
  try{
    const data=await api('PUT',`/api/products?id=${editingProductId}`,payload);

    console.log('[submitEditProduct] ← response:', data);
    if(!data.success)throw new Error(data.error);
    toast('✓ تم تحديث المنتج','success');
    document.getElementById('edit-modal').style.display='none';
    await loadAllProducts();
  }catch(err){
    console.error('[submitEditProduct] ✗ error:', err);
    toast('خطأ: '+err.message,'error');
  }
  finally{btn.disabled=false;btn.innerHTML='<i class="fas fa-save"></i> حفظ التعديلات';}
}

/* ══ QUICK TOGGLE OUT OF STOCK ══ */
async function quickToggleOos(id) {
  const p = allProducts.find(x => x.id === id);
  if (!p) return;
  const newStatus = !p.is_out_of_stock;
  const btn = document.getElementById(`oos-btn-${id}`);
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
  }
  try {
    const data = await api('PUT', `/api/products?id=${id}`, {
      is_out_of_stock: newStatus
    });
    if (!data.success) throw new Error(data.error || 'فشل التحديث');
    p.is_out_of_stock = newStatus;
    toast(newStatus ? 'تم تحديد المنتج: نفد المخزون (سولد أوت)' : 'تم تحديد المنتج: متاح في المخزون', 'success');
    renderProductsTable();
  } catch (err) {
    console.error('[quickToggleOos] error:', err);
    toast('خطأ: ' + err.message, 'error');
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `<i class="fas ${p.is_out_of_stock ? 'fa-ban' : 'fa-box-open'}"></i> ${p.is_out_of_stock ? 'سولد أوت (نفد)' : 'متاح (متوفر)'}`;
    }
  }
}

/* ══ DELETE PRODUCT ══ */
function openDeleteModal(id){
  const p = allProducts.find(x => x.id === id);
  if (!p) return;
  deletingProductId = id;
  document.getElementById('delete-product-name').textContent = p.name;
  document.getElementById('delete-modal').style.display = '';
}
function closeDeleteModal(e){if(e&&e.target!==document.querySelector('#delete-modal .modal-overlay'))return;document.getElementById('delete-modal').style.display='none';deletingProductId=null;}
async function confirmDelete(){
  if (!deletingProductId) return;
  const btn = document.getElementById('btn-delete-confirm');
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الحذف...';
  console.log('[confirmDelete] → DELETE /api/products?id=' + deletingProductId);
  try{
    const data = await api('DELETE', `/api/products?id=${deletingProductId}`, { id: deletingProductId });
    console.log('[confirmDelete] ← response:', data);
    if (!data.success) throw new Error(data.error);
    toast('✓ تم حذف المنتج نهائياً', 'success');
    document.getElementById('delete-modal').style.display = 'none';
    deletingProductId = null;
    await loadAllProducts();
  }catch(err){
    console.error('[confirmDelete] ✗ error:', err);
    toast('خطأ في الحذف: ' + err.message, 'error');
  }
  finally{
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-trash"></i> حذف نهائياً';
  }
}

/* ══ ORDERS ══ */
const ORDER_STATUS_LABELS = {
  pending:   'معلق',
  confirmed: 'مؤكد',
  shipped:   'جارٍ الشحن',
  delivered: 'تم التسليم',
  cancelled: 'ملغي',
  canceled:  'ملغي',
};
/* the select is built from this, so a status never appears twice */
const ORDER_STATUS_OPTIONS = ['pending', 'confirmed', 'shipped', 'delivered', 'canceled'];
const isCanceled = st => st === 'canceled' || st === 'cancelled';
const ORDER_STATUS_COLORS = {
  pending:   'var(--orange)',
  confirmed: 'var(--blue)',
  shipped:   'var(--purple)',
  delivered: 'var(--green)',
  cancelled: 'var(--red)',
  canceled:  'var(--red)',
};

async function loadOrders(){
  clearPanelError('orders');
  try{
   const data=await api('GET','/api/orders');

    if(!data.success)throw new Error(data.error);
    allOrders=data.orders||[];
    renderOrdersTable();updateStats();renderSalesSummary();updateNewOrdersBadge();
  }catch(err){failTableRows('orders-table-body','loadOrders',err.message);
    showPanelError('orders','loadOrders',err.message);toast('فشل تحميل الطلبات: '+err.message,'error');}
}

/* ══ SALES SUMMARY (نفس صفحة الطلبات) ══ */
/* a plain, always-visible count of orders still waiting for review */
function updateNewOrdersBadge(){
  const badge=document.getElementById('new-orders-badge');
  if(!badge)return;
  const n=(allOrders||[]).filter(o=>o.status==='pending').length;
  badge.textContent=String(n);
  badge.style.display=n>0?'inline-block':'none';
}
function renderSalesSummary(){
  const body = document.getElementById('sales-summary-table-body');
  if (!body) return;

  const orders = allOrders || [];
  const targetOrders = salesFilterMode === 'delivered'
    ? orders.filter(o => o.status === 'delivered')
    : orders.filter(o => o.status !== 'cancelled');

  const orderCount = targetOrders.length;
  let wholesaleTotal = 0;
  let revenueTotal = 0;
  let profitTotal = 0;

  const salesByKey = {};
  let hasItemData = false;

  targetOrders.forEach(o => {
    const fin = calculateOrderFinancials(o);
    wholesaleTotal += fin.totalCost;
    revenueTotal += fin.netRevenue;
    profitTotal += fin.profit;

    if (Array.isArray(fin.items) && fin.items.length) {
      hasItemData = true;
      fin.items.forEach(it => {
        const key = it.id || it.product_id || it.name || it.product_name;
        if (!key) return;
        const qty = Number(it.quantity || it.qty || 1);
        const sellPrice = Number(it.finalPrice || it.price || 0);

        if (!salesByKey[key]) {
          salesByKey[key] = { name: it.name || it.product_name || 'منتج', qty: 0, revenue: 0 };
        }
        salesByKey[key].qty += qty;
        salesByKey[key].revenue += sellPrice * qty;
      });
    }
  });

  const marginPct = revenueTotal > 0 ? ((profitTotal / revenueTotal) * 100).toFixed(1) : '0';

  const lblEl = document.getElementById('sum-order-lbl');
  if (lblEl) lblEl.textContent = salesFilterMode === 'delivered' ? 'الطلبات المسلمة' : 'جميع الطلبات النشطة';

  document.getElementById('sum-order-count').textContent = orderCount;
  document.getElementById('sum-wholesale').textContent = wholesaleTotal.toLocaleString('en-US') + ' ج.م';
  document.getElementById('sum-revenue').textContent = revenueTotal.toLocaleString('en-US') + ' ج.م';
  document.getElementById('sum-profit').textContent = profitTotal.toLocaleString('en-US') + ' ج.م';
  
  const marginEl = document.getElementById('sum-margin');
  if (marginEl) marginEl.textContent = marginPct + '%';

  const products = allProducts || [];
  if (!products.length) {
    body.innerHTML = '<tr><td colspan="5"><div class="empty-state"><i class="fas fa-tshirt"></i>لا توجد منتجات بعد</div></td></tr>';
    document.getElementById('sum-top-product').textContent = '—';
    return;
  }

  let rows = [];
  if (hasItemData) {
    const totalUnits = Object.values(salesByKey).reduce((s, v) => s + v.qty, 0) || 1;
    rows = products.map(p => {
      const match = salesByKey[p.id] || Object.values(salesByKey).find(v => v.name === p.name);
      const qty = match ? match.qty : 0;
      const rev = match ? match.revenue : 0;
      const pct = totalUnits ? ((qty / totalUnits) * 100) : 0;
      return { name: p.name, price: p.price, qty, rev, pct };
    }).sort((a, b) => b.qty - a.qty);
    
    const top = rows[0];
    document.getElementById('sum-top-product').textContent = top && top.qty > 0 ? top.name : '—';
  } else {
    rows = products.map(p => ({ name: p.name, price: p.price, qty: 0, rev: 0, pct: 0 }));
    document.getElementById('sum-top-product').textContent = '—';
  }

  body.innerHTML = rows.map(r => `<tr>
    <td>${htmlEsc(r.name)}</td>
    <td class="price-col">${htmlEsc(String(r.price))} ج.م</td>
    <td>${r.qty}</td>
    <td>${r.rev.toLocaleString('en-US')} ج.م</td>
    <td>${r.pct.toFixed(1)}%</td>
  </tr>`).join('');
}

let ordersReceiptFilter = 'all';

function receiptState(o) {
  const note = String(o.admin_note || '');
  if (note.startsWith('RECEIPT_REJECTED')) return 'rejected';
  if (o.receipt_url) return 'has';
  return 'none';
}

function setOrdersReceiptFilter(value, opts) {
  ordersReceiptFilter = (opts && opts.value) || (typeof value === 'string' ? value : (value && value.target ? value.target.value : 'all'));
  renderOrdersTable();
}

function renderOrdersTable(){
  const tbody = document.getElementById('orders-table-body');
  if (!tbody) return;
  const visible = allOrders.filter(o => {
    const st = receiptState(o);
    if (ordersReceiptFilter === 'all') return true;
    if (ordersReceiptFilter === 'has') return st === 'has';
    if (ordersReceiptFilter === 'none') return st === 'none';
    if (ordersReceiptFilter === 'rejected') return st === 'rejected';
    if (ordersReceiptFilter === 'pending-review') return st === 'has' && o.status === 'pending';
    return true;
  });
  if (!allOrders.length) {
    tbody.innerHTML = '<tr><td colspan="10"><div class="empty-state"><i class="fas fa-shopping-bag"></i>لا توجد طلبات بعد.</div></td></tr>';
    return;
  }
  if (!visible.length) {
    tbody.innerHTML = '<tr><td colspan="10"><div class="empty-state"><i class="fas fa-filter"></i>مفيش طلبات مطابقة للفلتر ده.</div></td></tr>';
    return;
  }
  renderOrdersCards(visible);
  tbody.innerHTML = visible.map(o => {
    const date = new Date(o.created_at).toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' });
    const statusLabel = ORDER_STATUS_LABELS[o.status] || htmlEsc(o.status);
    const statusColor = ORDER_STATUS_COLORS[o.status] || 'var(--muted)';
    const payLabel = o.payment_method === 'full' ? 'دفع كامل' : (o.payment_method === 'cod' ? 'عند الاستلام' : 'تحويل');
    const fin = calculateOrderFinancials(o);
    const canceled = isCanceled(o.status);
    const profitColor = canceled ? 'var(--muted)' : (fin.profit >= 0 ? '#22c55e' : '#ef4444');
    const profitPrefix = canceled ? '' : (fin.profit >= 0 ? '+' : '');
    const profitText = canceled ? 'ملغي — بدون ربح' : `${profitPrefix}${fin.profit.toLocaleString('en-US')} ج.م`;

    const items = Array.isArray(o.items) ? o.items : [];
    const thumbs = items.slice(0, 3).map(i => {
      const img = i.image || i.img || '';
      const name = i.name || i.color || '';
      const qty = i.qty || i.quantity || 1;
      return `<div style="display:flex;align-items:center;gap:6px;margin-bottom:4px">
        ${img ? `<img src="${htmlEsc(img)}" alt="" style="width:34px;height:34px;object-fit:cover;border-radius:7px;border:1px solid var(--border)">`
              : `<div style="width:34px;height:34px;border-radius:7px;background:var(--surface);display:grid;place-items:center;color:var(--muted)"><i class="fas fa-image"></i></div>`}
        <span style="font-size:.72rem;line-height:1.3">${htmlEsc(name)}${qty > 1 ? ` ×${qty}` : ''}</span>
      </div>`;
    }).join('') + (items.length > 3 ? `<span style="font-size:.68rem;color:var(--muted)">+${items.length - 3} كمان</span>` : '');
    const rState = receiptState(o);
    const rChip = rState === 'rejected'
      ? '<span style="font-size:.68rem;font-weight:800;color:#ef4444">مرفوض</span>'
      : rState === 'has'
        ? '<span style="font-size:.68rem;font-weight:800;color:#22c55e">مرفوع</span>'
        : '<span style="font-size:.68rem;color:var(--muted)">مفيش</span>';
    const receiptCell = `${o.receipt_url
      ? `<a href="${htmlEsc(o.receipt_url)}" target="_blank" rel="noopener" title="افتحي الإيصال"><img src="${htmlEsc(o.receipt_url)}" alt="إيصال" style="width:44px;height:44px;object-fit:cover;border-radius:7px;border:1px solid var(--border)"></a>`
      : '<span style="font-size:.7rem;color:var(--muted)">—</span>'}
      <div style="margin-top:4px">${rChip}</div>`;
    return `<tr>
      <td><strong>${htmlEsc(o.order_number)}</strong></td>
      <td style="min-width:150px">${thumbs || '<span style="font-size:.7rem;color:var(--muted)">—</span>'}</td>
      <td><div style="font-weight:700">${htmlEsc(o.customer_name)}</div><div dir="ltr" style="font-size:.72rem;color:var(--muted);text-align:right">${htmlEsc(o.phone || o.customer_phone || '—')}</div></td>
      <td>${htmlEsc(o.governorate || '—')}</td>
      <td class="price-col">${htmlEsc(String(o.total))} ج.م</td>
      <td>${htmlEsc(payLabel)}</td>
      <td><span class="badge" style="background:${statusColor}22;color:${statusColor}">${statusLabel}</span></td>
      <td>${receiptCell}</td>
      <td>${htmlEsc(date)}</td>
      <td><div class="actions-col" style="display:flex;gap:6px;align-items:center">
        <select class="form-group" style="background:var(--surface);border:1px solid var(--border);color:var(--text);font-family:'Alexandria',sans-serif;font-size:.78rem;padding:5px 8px;border-radius:8px;outline:none"
          data-ev="change" data-fn="updateOrderStatus" data-args='[${JSON.stringify(htmlEsc(o.id))},{"value":true}]'>
          ${ORDER_STATUS_OPTIONS.map(v=>`<option value="${v}"${(o.status===v || (v==='canceled' && o.status==='cancelled'))?' selected':''}>${ORDER_STATUS_LABELS[v]}</option>`).join('')}
        </select>
        <button class="btn btn-ghost btn-sm" data-ev="click" data-fn="openOrderDetails" data-args='[${JSON.stringify(htmlEsc(o.id))}]' title="تفاصيل الطلب"><i class="fas fa-eye"></i></button>
        ${rState === 'has' ? `<button class="btn btn-gold btn-sm" data-ev="click" data-fn="openOrderDetails" data-args='[${JSON.stringify(htmlEsc(o.id))}]' title="مراجعة الإيصال"><i class="fas fa-receipt"></i> مراجعة</button>` : ''}
      </div></td>
    </tr>`;
  }).join('');
}

function renderOrdersCards(list) {
  const box = document.getElementById('orders-cards');
  if (!box) return;
  if (!list.length) { box.innerHTML = '<div class="empty-state">مفيش طلبات مطابقة للفلتر ده.</div>'; return; }
  box.innerHTML = list.map(o => {
    const items = Array.isArray(o.items) ? o.items : [];
    const statusLabel = ORDER_STATUS_LABELS[o.status] || o.status;
    const statusColor = ORDER_STATUS_COLORS[o.status] || 'var(--muted)';
    const rState = receiptState(o);
    const rChip = rState === 'rejected' ? '<span style="color:#ef4444;font-weight:800">إيصال مرفوض</span>'
      : rState === 'has' ? '<span style="color:#22c55e;font-weight:800">إيصال مرفوع</span>'
      : '<span style="color:var(--muted)">بدون إيصال</span>';
    const thumbs = items.map(i => `<span class="ord-item">${i.image ? `<img src="${htmlEsc(i.image)}" alt="">` : ''}${htmlEsc(i.name || '')}${(i.qty || 1) > 1 ? ` ×${i.qty}` : ''}</span>`).join('');
    return `<div class="ord-card">
      <div class="ord-top">
        <span class="ord-code">${htmlEsc(o.order_number)}</span>
        <span class="badge" style="background:${statusColor}22;color:${statusColor}">${statusLabel}</span>
      </div>
      <div class="ord-row"><span>العميل</span><b>${htmlEsc(o.customer_name || '—')}</b></div>
      <div class="ord-row"><span>الموبايل</span><b dir="ltr">${htmlEsc(o.phone || o.customer_phone || '—')}</b></div>
      <div class="ord-row"><span>المحافظة</span><b>${htmlEsc(o.governorate || '—')}</b></div>
      <div class="ord-row"><span>الإجمالي</span><b>${htmlEsc(String(o.total))} ج.م</b></div>
      <div class="ord-row"><span>الإيصال</span><b>${rChip}</b></div>
      <div class="ord-items">${thumbs || '<span style="font-size:.72rem;color:var(--muted)">مفيش منتجات</span>'}</div>
      <div class="ord-actions">
        <button class="btn btn-gold btn-sm" data-ev="click" data-fn="openOrderDetails" data-args='[${JSON.stringify(htmlEsc(o.id))}]'><i class="fas fa-eye"></i> تفاصيل${rState === 'has' ? ' ومراجعة' : ''}</button>
        ${o.receipt_url ? `<a class="btn btn-ghost btn-sm" href="${htmlEsc(o.receipt_url)}" target="_blank" rel="noopener"><i class="fas fa-receipt"></i> الإيصال</a>` : ''}
      </div>
    </div>`;
  }).join('');
}

async function updateOrderStatus(id,status){
  try{
   const data=await api('PUT',`/api/orders?id=${id}`,{status});

    if(!data.success)throw new Error(data.error);
    const idx=allOrders.findIndex(o=>o.id===id);
    if(idx>-1)allOrders[idx].status=status;
    renderOrdersTable();
    toast('✓ تم تحديث حالة الطلب','success');
  }catch(err){toast('خطأ: '+err.message,'error');loadOrders();}
}

/* ── PROMO CODES LOGIC ── */
var allPromoCodes = [];
async function loadPromoCodes() {
  clearPanelError('promocodes');
  try {
    const data = await api('GET', '/api/promocodes');
    allPromoCodes = data.promocodes || [];
    renderPromoCodesTable();
  } catch (err) {
    const tbody = document.getElementById('promocodes-table-body');
    if (tbody) tbody.innerHTML = '<tr><td colspan="7"><div class="empty-state">مقدرناش نجيب الأكواد — ' + htmlEsc(err.message) + '</div></td></tr>';
    showPanelError('promocodes','loadPromoCodes',err.message);
  }
}

function renderPromoCodesTable() {
  const tbody = document.getElementById('promocodes-table-body');
  if (!tbody) return;
  if (!allPromoCodes.length) {
    tbody.innerHTML = '<tr><td colspan="7"><div class="empty-state"><i class="fas fa-ticket-alt"></i>لا توجد أكواد خصم حالية</div></td></tr>';
    return;
  }
  tbody.innerHTML = allPromoCodes.map(p => {
    const isPercent = p.discount_type === 'percent';
    const valText = isPercent ? `${p.discount_value}%` : `${p.discount_value} ج.م`;
    const minSpendText = p.min_spend ? `${p.min_spend} ج.م` : 'بدون حد أدنى';
    const activeBadge = p.is_active
      ? '<span class="badge" style="background:rgba(34,197,94,.15);color:#22c55e">نشط</span>'
      : '<span class="badge" style="background:rgba(239,68,68,.15);color:#ef4444">معطل</span>';
    return `<tr>
      <td><strong style="letter-spacing:1px;font-family:monospace;font-size:.95rem">${htmlEsc(p.code)}</strong></td>
      <td>${isPercent ? 'نسبة مئوية' : 'مبلغ ثابت'}</td>
      <td><strong style="color:var(--gold)">${valText}</strong></td>
      <td>${minSpendText}</td>
      <td style="font-size:.78rem">${
        p.is_used_up ? '<span style="color:#ef4444;font-weight:800">خلص (' + (Number(p.used_count)||0) + ' استخدام)</span>'
        : p.max_uses > 0 ? (Number(p.used_count)||0) + ' من ' + p.max_uses
        : (Number(p.used_count)||0) + ' استخدام · بدون حد'
      }</td>
      <td>${activeBadge}</td>
      <td>
        <div class="actions-col">
          <button class="btn ${p.is_active ? 'btn-red' : 'btn-green'} btn-sm" data-ev="click" data-fn="togglePromoStatus" data-args='[${JSON.stringify(htmlEsc(p.code))},${!p.is_active}]'>
            ${p.is_active ? 'تعطيل' : 'تفعيل'}
          </button>
          <button class="btn btn-red btn-sm" data-ev="click" data-fn="deletePromoCode" data-args='[${JSON.stringify(htmlEsc(p.code))}]'><i class="fas fa-trash"></i></button>
        </div>
      </td>
    </tr>`;
  }).join('');
}

async function submitAddPromoCode() {
  const code = document.getElementById('promo-code').value.trim().toUpperCase();
  const type = document.getElementById('promo-type').value;
  const value = document.getElementById('promo-value').value;
  const minSpend = document.getElementById('promo-min-spend').value;
  const expiresEl = document.getElementById('promo-expires');
  const expiresAt = expiresEl && expiresEl.value ? new Date(expiresEl.value + 'T23:59:59').toISOString() : '';

  document.getElementById('err-promo-code').textContent = '';
  document.getElementById('err-promo-value').textContent = '';

  let ok = true;
  if (!code) { document.getElementById('err-promo-code').textContent = 'الكود مطلوب'; ok = false; }
  if (!value || Number(value) <= 0) { document.getElementById('err-promo-value').textContent = 'قيمة غير صحيحة'; ok = false; }
  if (!ok) return;

  const btn = document.getElementById('btn-promo-submit');
  btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جارٍ الحفظ...';

  try {
    const data = await api('PUT', '/api/promocodes', {
      code,
      discount_type: type,
      discount_value: Number(value),
      min_spend: Number(minSpend || 0),
      is_active: true,
      expires_at: expiresAt,
      max_uses: Number((document.getElementById('promo-max-uses')||{}).value||0)||0
    });

    if (!data.success) throw new Error(data.error);
    toast('✓ تم إضافة كود الخصم بنجاح', 'success');
    document.getElementById('promo-code').value = '';
    document.getElementById('promo-value').value = '';
    document.getElementById('promo-min-spend').value = '';
    if (expiresEl) expiresEl.value = '';
    const mu = document.getElementById('promo-max-uses'); if (mu) mu.value = '';
    await loadPromoCodes();
  } catch (err) {
    toast('خطأ: ' + err.message, 'error');
  } finally {
    btn.disabled = false; btn.innerHTML = '<i class="fas fa-plus"></i> إضافة البرومو كود';
  }
}

async function togglePromoStatus(code, isActive) {
  try {
    const p = allPromoCodes.find(x => x.code === code);
    if (!p) return;
    const data = await api('PUT', '/api/promocodes', {
      code: p.code,
      discount_type: p.discount_type,
      discount_value: p.discount_value,
      min_spend: p.min_spend,
      is_active: isActive
    });
    if (!data.success) throw new Error(data.error);
    toast('✓ تم تحديث حالة الكود', 'success');
    await loadPromoCodes();
  } catch (err) {
    toast('خطأ: ' + err.message, 'error');
  }
}

async function deletePromoCode(code) {
  if (!confirm(`هل أنت تأكد من حذف كود الخصم ${code}؟`)) return;
  try {
    const data = await api('DELETE', `/api/promocodes?code=${encodeURIComponent(code)}`);
    if (!data.success) throw new Error(data.error);
    toast('✓ تم حذف كود الخصم', 'success');
    await loadPromoCodes();
  } catch (err) {
    toast('خطأ: ' + err.message, 'error');
  }
}

/* ── Auto-slug ── */
document.getElementById('cat-name').addEventListener('input',function(){
  const slug=document.getElementById('cat-slug');
  if(!slug.dataset.manual)slug.value=this.value.trim().toLowerCase().replace(/\s+/g,'-').replace(/[^\w-]/g,'');
});
document.getElementById('cat-slug').addEventListener('input',function(){this.dataset.manual='1';});

/* ══ FILE LIBRARY ══ */
async function loadFiles(){
  clearPanelError('files');
  const grid=document.getElementById('files-grid');
  if(!grid)return;
  grid.innerHTML='<div class="empty-state"><i class="fas fa-spinner fa-spin" style="color:var(--gold)"></i>جارٍ التحميل...</div>';
  try{
    const data=await api('GET','/api/files');
    const files=data.files||[];
    if(!files.length){grid.innerHTML='<div class="empty-state"><i class="fas fa-folder-open"></i>المكتبة فاضية</div>';return;}
    grid.innerHTML=files.map(f=>`
      <div style="background:var(--card);border:1px solid var(--border);border-radius:var(--radius);overflow:hidden">
        <img src="${f.url}" alt="${htmlEsc(f.name)}" style="width:100%;aspect-ratio:1;object-fit:cover;display:block">
        <div style="padding:8px">
          <div style="font-size:.72rem;color:var(--muted);word-break:break-all;margin-bottom:6px">${htmlEsc(f.name)}</div>
          <div style="display:flex;gap:6px">
            <button class="btn btn-ghost btn-sm" style="flex:1" data-ev="click" data-fn="copyFileUrl" data-args='[${JSON.stringify(f.url)}]'><i class="fas fa-link"></i></button>
            <button class="btn btn-red btn-sm" style="flex:1" data-ev="click" data-fn="deleteLibraryFile" data-args='[${JSON.stringify(f.id)}]'><i class="fas fa-trash"></i></button>
          </div>
        </div>
      </div>`).join('');
  }catch(err){grid.innerHTML='<div class="empty-state">فشل التحميل: '+htmlEsc(err.message)+'</div>';}
}

function copyFileUrl(url){
  if(navigator.clipboard)navigator.clipboard.writeText(url).catch(()=>{});
  toast('✓ تم نسخ الرابط','success');
}

async function uploadLibraryFile(event){
  const file=event.target.files[0]; if(!file)return;
  const errBox=document.getElementById('err-file'); if(errBox)errBox.textContent='';
  try{
    const base64=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file);});
    const data=await api('POST','/api/files',{data:base64,fileName:file.name});
    if(!data.success)throw new Error(data.error);
    toast('✓ تم رفع الصورة','success');
    event.target.value='';
    await loadFiles();
  }catch(err){
    if(errBox)errBox.textContent=err.message;
    toast('فشل الرفع: '+err.message,'error');
  }
}

async function deleteLibraryFile(id){
  try{
    const data=await api('DELETE','/api/files?id='+encodeURIComponent(id));
    if(!data.success)throw new Error(data.error);
    toast('✓ تم حذف الصورة','success');
    await loadFiles();
  }catch(err){toast('خطأ: '+err.message,'error');}
}

/* ══ SETTINGS ══ */
let settingsState={shipping:[],pay:{},site:{}};

async function loadSettingsPanel(){
  clearPanelError('settings');
  try{
    const data=await api('GET','/api/settings');
    settingsState=data.settings||{shipping:[],pay:{},site:{}};
    const pay=settingsState.pay||{};
    const i1=document.getElementById('set-instapay'); if(i1)i1.value=(pay.instapay&&pay.instapay.value)||'';
    const i2=document.getElementById('set-vfcash');   if(i2)i2.value=(pay.vfcash&&pay.vfcash.value)||'';
    const cf=document.getElementById('set-cod-fee');  if(cf)cf.value=Number(pay.cod_fee)>0?Number(pay.cod_fee):'';
    const fm=document.getElementById('set-freeship-min'); if(fm)fm.value=Number(pay.free_ship_min)>0?Number(pay.free_ship_min):'';
    const fo=document.getElementById('set-first-order'); if(fo){const v=Number((settingsState.offers||{}).first_order_percent)||0; fo.value=v>0?v:'';}
    const acc=document.getElementById('set-accounts-enabled'); if(acc)acc.checked=!!(settingsState.accounts||{}).enabled;
    renderFreeShipGovs(pay.free_ship_govs);
    renderShippingRows();
  }catch(err){failTableRows('shipping-rows','loadSettingsPanel',err.message);
    showPanelError('settings','loadSettingsPanel',err.message);toast('فشل تحميل الإعدادات: '+err.message,'error');}
}

function renderFreeShipGovs(selected){
  const box=document.getElementById('freeship-govs');
  if(!box)return;
  const chosen=Array.isArray(selected)?selected.map(String):[];
  const govs=Array.isArray(settingsState.shipping)?settingsState.shipping:[];
  if(!govs.length){box.innerHTML='<span style="font-size:.75rem;color:var(--muted)">ضيف المحافظات الأول في الجدول تحت.</span>';return;}
  box.innerHTML=govs.map(g=>`
    <label style="display:inline-flex;align-items:center;gap:6px;font-size:.78rem;background:var(--surface);border:1px solid var(--border);border-radius:9px;padding:6px 10px;cursor:pointer">
      <input type="checkbox" data-freeship-gov="${htmlEsc(g.id||'')}" ${chosen.includes(String(g.id||''))?'checked':''} />
      ${htmlEsc(g.name||'')}
    </label>`).join('');
}

function renderShippingRows(){
  const tbody=document.getElementById('shipping-rows');
  if(!tbody)return;
  const rows=Array.isArray(settingsState.shipping)?settingsState.shipping:[];
  if(!rows.length){tbody.innerHTML='<tr><td colspan="4"><div class="empty-state">مفيش محافظات</div></td></tr>';return;}
  tbody.innerHTML=rows.map((g,i)=>`
    <tr>
      <td><input type="text" value="${htmlEsc(g.name||'')}" data-ship="name" data-i="${i}" style="width:100%;background:var(--surface);border:1px solid var(--border);color:var(--text);font-family:'Alexandria',sans-serif;padding:8px;border-radius:8px"></td>
      <td><input type="number" min="0" value="${Number(g.fee||0)}" data-ship="fee" data-i="${i}" style="width:90px;background:var(--surface);border:1px solid var(--border);color:var(--text);font-family:'Alexandria',sans-serif;padding:8px;border-radius:8px"></td>
      <td><input type="text" dir="ltr" value="${htmlEsc(g.eta||'')}" data-ship="eta" data-i="${i}" style="width:100%;background:var(--surface);border:1px solid var(--border);color:var(--text);font-family:'Alexandria',sans-serif;padding:8px;border-radius:8px;text-align:right"></td>
      <td><button class="btn btn-red btn-sm" data-ev="click" data-fn="removeShippingRow" data-args='[${i}]'><i class="fas fa-trash"></i></button></td>
    </tr>`).join('');
  tbody.querySelectorAll('input[data-ship]').forEach(inp=>{
    inp.addEventListener('input',()=>{
      const row=settingsState.shipping[Number(inp.dataset.i)];
      if(!row)return;
      row[inp.dataset.ship]=inp.dataset.ship==='fee'?Number(inp.value||0):inp.value;
    });
  });
}

function addShippingRow(){
  if(!Array.isArray(settingsState.shipping))settingsState.shipping=[];
  settingsState.shipping.push({id:'gov'+(settingsState.shipping.length+1),name:'',fee:60,eta:'2–3 أيام عمل'});
  renderShippingRows();
}

function removeShippingRow(i){
  settingsState.shipping.splice(i,1);
  renderShippingRows();
}

async function saveSettingsPanel(){
  const btn=document.getElementById('btn-settings-save');
  if(btn){btn.disabled=true;btn.innerHTML='<i class="fas fa-spinner fa-spin"></i> جارٍ الحفظ...';}
  try{
    const shipping=(settingsState.shipping||[]).map((g,i)=>({
      id:String(g.id||('gov'+(i+1))).toLowerCase().replace(/[^a-z0-9-]/g,'')||('gov'+(i+1)),
      name:String(g.name||'').trim(),
      fee:Number(g.fee||0),
      eta:String(g.eta||'').trim(),
    })).filter(g=>g.name);
    const pay={
      instapay:{...((settingsState.pay||{}).instapay||{label:'إنستاباي',hint:'حوّلي الإجمالي على عنوان إنستاباي ده وارفعي صورة الإيصال:'}),value:document.getElementById('set-instapay').value.trim()},
      vfcash:{...((settingsState.pay||{}).vfcash||{label:'فودافون كاش',hint:'حوّلي الإجمالي على محفظة فودافون كاش وارفعي صورة الإيصال:'}),value:document.getElementById('set-vfcash').value.trim()},
      cod_fee:Math.max(0,Math.round(Number((document.getElementById('set-cod-fee')||{}).value||0))||0),
      free_ship_min:(()=>{const v=((document.getElementById('set-freeship-min')||{}).value||'').trim();return v===''?0:Math.max(0,Math.round(Number(v)||0));})(),
      free_ship_govs:[...document.querySelectorAll('[data-freeship-gov]')].filter(c=>c.checked).map(c=>c.dataset.freeshipGov),
    };
    const firstOrderEl=document.getElementById('set-first-order');
    const offers={...(settingsState.offers||{}), first_order_percent:Math.max(0,Math.min(90,Math.round(Number((firstOrderEl||{}).value||0))||0))};
    const accounts={...(settingsState.accounts||{}), enabled:!!(document.getElementById('set-accounts-enabled')||{}).checked};
    const data=await api('PUT','/api/settings',{shipping,pay,offers,accounts});
    if(!data.success)throw new Error(data.error);
    toast('✓ تم حفظ الإعدادات','success');
    await loadSettingsPanel();
  }catch(err){toast('خطأ: '+err.message,'error');}
  finally{if(btn){btn.disabled=false;btn.innerHTML='<i class="fas fa-save"></i> حفظ الإعدادات';}}
}

/* ══ ORDER DETAILS ══ */
function closeOrderDetails(e){
  if(e && e.target !== document.querySelector('#order-details-modal .modal-overlay')) return;
  document.getElementById('order-details-modal').style.display='none';
}


async function approveReceipt(id){
  try{
    const data=await api('PUT','/api/orders/'+encodeURIComponent(id),{receipt_decision:'approve'});
    if(!data.success)throw new Error(data.error);
    toast('✓ الإيصال اتقبل والطلب اتأكد','success');
    document.getElementById('order-details-modal').style.display='none';
    await loadOrders();
  }catch(err){toast('خطأ: '+err.message,'error');}
}
async function rejectReceipt(id){
  const reason=(window.prompt('سبب رفض الإيصال (العميل هيشوفه):')||'').trim();
  if(!reason)return;
  if(reason.length<4){toast('اكتبي سبب واضح (4 حروف على الأقل)','error');return;}
  try{
    const data=await api('PUT','/api/orders/'+encodeURIComponent(id),{receipt_decision:'reject',reason});
    if(!data.success)throw new Error(data.error);
    toast('تم رفض الإيصال — العميل هيشوف السبب في صفحة التتبع','success');
    document.getElementById('order-details-modal').style.display='none';
    await loadOrders();
  }catch(err){toast('خطأ: '+err.message,'error');}
}

/* the customer-facing confirmation text: order code, items, total, ETA, track link.
   Plain Arabic only: no emoji, no symbols a phone keyboard cannot show. */
function orderConfirmMessage(o){
  const items = Array.isArray(o.items) ? o.items : [];
  const ship = Number(o.shipping_cost ?? o.shipping) || 0;
  const total = Number(o.total) || 0;
  const cod = o.payment_method !== 'full';
  const code = o.order_number || o.code || o.id;
  const lines = [
    `أهلاً ${o.customer_name || ''}،`,
    'استلمنا طلبك من G-LINE.',
    `كود الطلب: ${code}`,
    '',
    'المنتجات:',
    ...items.map(i => `- ${i.name || ''} (عدد ${i.qty || i.quantity || 1}) - ${(Number(i.price) || 0) * (i.qty || i.quantity || 1)} ج.م`),
    '',
    `الشحن: ${ship} ج.م، الإجمالي: ${total} ج.م`,
    cod
      ? `المطلوب تحويله دلوقتي: مصاريف الشحن ${ship} ج.م بس (ديبوزيت)، والباقي ${Math.max(0, total - ship)} ج.م بيتدفع للمندوب عند الاستلام.`
      : 'المطلوب تحويله دلوقتي: إجمالي الطلب كامل قبل الشحن.',
    o.eta ? `التوصيل المتوقع: ${o.eta}` : '',
    '',
    'تتابع طلبك من هنا:',
    `https://g-line-eta.vercel.app/track.html?code=${encodeURIComponent(code)}`,
    '',
    'لو عندك أي استفسار كلمنا على نفس الرقم ده.',
  ];
  return lines.filter(l => l !== undefined && l !== null && l !== '').join('\n').replace(/\n{3,}/g, '\n\n');
}

function copyOrderMessage(){
  const el = document.getElementById('order-confirm-text');
  if(!el) return;
  const text = el.value;
  const done = () => toast('✓ رسالة التأكيد اتنسخت — ابعتها على واتساب','success');
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(done).catch(()=>{ el.select(); document.execCommand('copy'); done(); });
  } else {
    el.select(); document.execCommand('copy'); done();
  }
}

function openOrderWhatsApp(phone){
  const el = document.getElementById('order-confirm-text');
  const text = el ? el.value : '';
  const digits = String(phone || '').replace(/[^0-9]/g, '');
  const intl = digits.startsWith('20') ? digits : '20' + digits.replace(/^0+/, '');
  const url = 'https://wa.me/' + intl + '?text=' + encodeURIComponent(text);
  window.open(url, '_blank', 'noopener');
}

/* a notification tap lands on /admin.html?order=CODE: open the orders tab,
   show that order's details, then clean the URL so a refresh does not repeat it */
async function openOrderFromUrl(){
  const params = new URLSearchParams(location.search);
  const code = (params.get('order') || '').trim();
  if (!code) return;
  history.replaceState(null, '', location.pathname);
  try {
    if (typeof window.switchPanelById === 'function') window.switchPanelById('orders');
    await new Promise(r => setTimeout(r, 900));
    if (typeof window.loadOrders === 'function') { try { await window.loadOrders(); } catch (e) {} }
    await new Promise(r => setTimeout(r, 600));
    const list = window.allOrders || [];
    const order = list.find(o => String(o.code || '').toUpperCase() === code.toUpperCase() || String(o.order_number || '').toUpperCase() === code.toUpperCase());
    if (order) {
      openOrderDetails(order.id);
      toast('فتحنا تفاصيل الأوردر ' + code, 'success');
    } else {
      toast('مفيش أوردر بالكود ' + code + ' — دي كل الطلبات', 'error');
    }
  } catch (e) { console.error('[deep-link]', e); }
}

window.openOrderFromUrl = openOrderFromUrl;

function openOrderDetails(id){
  const o = (allOrders||[]).find(x => String(x.id) === String(id) || String(x.uuid) === String(id));
  if(!o) return;
  const items = Array.isArray(o.items) ? o.items : [];
  const statusLabel = ORDER_STATUS_LABELS[o.status] || o.status;
  const row = (k,v)=>`<div style="display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px dashed var(--border)"><span style="color:var(--muted)">${k}</span><span style="font-weight:700;text-align:left">${v}</span></div>`;
  const body = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px 24px;font-size:.85rem">
      ${row('رقم الطلب', `<strong>${htmlEsc(o.order_number||o.id)}</strong>`)}
      ${row('الحالة', `<span class="badge" style="background:${ORDER_STATUS_COLORS[o.status]||'var(--muted)'}22;color:${ORDER_STATUS_COLORS[o.status]||'var(--muted)'}">${statusLabel}</span>`)}
      ${row('الاسم', htmlEsc(o.customer_name||'—'))}
      ${row('الموبايل', `<bdi dir="ltr">${htmlEsc(o.phone||'—')}</bdi>`)}
      ${row('المحافظة', htmlEsc(o.governorate||'—'))}
      ${row('العنوان', htmlEsc(o.address||'—'))}
      ${row('طريقة الدفع', htmlEsc(o.payment_method === 'full' ? 'دفع المبلغ كامل' : (o.payment_method === 'cod' ? 'دفع عند الاستلام' : (o.payment_method || '—'))))}
      ${row('المطلوب تحويله', (o.payment_method === 'full' ? 'الإجمالي كامل: ' : 'الديبوزيت (الشحن): ') + (Number(o.payment_method === 'full' ? (o.total||0) : (o.shipping_cost ?? o.shipping)||0)) + ' ج.م')}
      ${row('حالة الإيصال', o.receipt_url ? '<span style="color:#22c55e;font-weight:800">مرفوع ✓</span>' : '<span style="color:#f59e0b;font-weight:800">مش مرفوع</span>')}
      ${row('التاريخ', new Date(o.created_at).toLocaleString('en-US'))}
      ${row('قيمة المنتجات', (Number(o.subtotal)||0)+' ج.م')}
      ${o.discount ? row('الخصم', '− '+(Number(o.discount)||0)+' ج.م') : ''}
      ${row('الشحن', (Number(o.shipping_cost ?? o.shipping)||0)+' ج.م')}
      ${row('الإجمالي', '<strong style="color:var(--gold)">'+(Number(o.total)||0)+' ج.م</strong>')}
    </div>
    <h4 style="margin:18px 0 8px;font-weight:900;font-size:.9rem">المنتجات</h4>
    ${items.map(i=>`
      <div style="display:flex;gap:12px;align-items:center;padding:10px;background:var(--card);border:1px solid var(--border);border-radius:10px;margin-bottom:8px">
        ${i.image ? `<img src="${i.image}" alt="" style="width:56px;height:56px;object-fit:cover;border-radius:8px">` : `<div style="width:56px;height:56px;border-radius:8px;background:var(--surface);display:grid;place-items:center;color:var(--muted)"><i class="fas fa-image"></i></div>`}
        <div style="flex:1">
          <div style="font-weight:700">${htmlEsc(i.name||'—')}</div>
          <div style="font-size:.75rem;color:var(--muted)">الكمية: ${i.qty||i.quantity||1} × ${Number(i.price)||0} ج.م</div>
        </div>
        <strong>${(Number(i.price)||0)*(i.qty||i.quantity||1)} ج.م</strong>
      </div>`).join('') || '<div class="empty-state">مفيش منتجات مسجلة</div>'}
    <h4 style="margin:18px 0 8px;font-weight:900;font-size:.9rem">إيصال التحويل</h4>
    ${o.receipt_url
      ? `<a href="${o.receipt_url}" target="_blank" rel="noopener"><img src="${o.receipt_url}" alt="الإيصال" style="width:100%;max-width:320px;border-radius:10px;border:1px solid var(--border)"></a>`
      : '<div class="empty-state">مفيش إيصال مرفوع</div>'}
    ${o.receipt_url ? `<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
      <button class="btn btn-gold btn-sm" data-ev="click" data-fn="approveReceipt" data-args='[${JSON.stringify(htmlEsc(o.id))}]'><i class="fas fa-check"></i> موافقة على الإيصال</button>
      <button class="btn btn-red btn-sm" data-ev="click" data-fn="rejectReceipt" data-args='[${JSON.stringify(htmlEsc(o.id))}]'><i class="fas fa-times"></i> رفض الإيصال</button>
    </div>` : ''}
    ${o.notes ? `<h4 style="margin:18px 0 8px;font-weight:900;font-size:.9rem">ملاحظات العميل</h4><p style="font-size:.85rem;color:var(--muted)">${htmlEsc(o.notes)}</p>` : ''}
    <h4 style="margin:18px 0 8px;font-weight:900;font-size:.9rem"><i class="fas fa-comment-dots" style="color:var(--gold);margin-left:6px"></i> رسالة تأكيد العميل</h4>
    <p style="font-size:.75rem;color:var(--muted);margin:0 0 8px">جاهزة للنسخ على واتساب — تعدّلها لو حبيت قبل ما تبعتها. مفيش إرسال تلقائي.</p>
    <textarea id="order-confirm-text" rows="9" dir="rtl" style="width:100%;background:var(--surface);border:1px solid var(--border);color:var(--text);font-family:'Alexandria',sans-serif;font-size:.82rem;line-height:1.9;padding:12px;border-radius:10px;resize:vertical">${htmlEsc(orderConfirmMessage(o))}</textarea>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
      <button class="btn btn-gold btn-sm" data-ev="click" data-fn="copyOrderMessage"><i class="fas fa-copy"></i> انسخ رسالة التأكيد</button>
      <button class="btn btn-ghost btn-sm" data-ev="click" data-fn="openOrderWhatsApp" data-args='[${JSON.stringify(htmlEsc(o.phone || ''))}]'><i class="fab fa-whatsapp"></i> افتح واتساب</button>
    </div>
  `;
  document.getElementById('order-details-body').innerHTML = body;
  document.getElementById('order-details-modal').style.display='';
}
