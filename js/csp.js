/* js/csp.js — the one dispatcher that replaces every inline on* handler, so the CSP
   can run without 'unsafe-inline'. Elements carry:
     data-fn="functionName"   data-ev="click|change|input|submit|keydown"
     data-args='[ ...json... ]'  ({"self":true} = the element, {"value":true} = its value,
                                  {"checked":true}, {"event":true}, {"id":"someId"})
     data-key="Enter"          only fire keydown for that key
     data-target="elementId"   for the built-in helpers below                     */
(function () {
  'use strict';

  /* an inline handler calls `GLINE.addToCart(...)`, so the receiver must stay GLINE —
     resolving the owner as well keeps methods that use `this` working */
  function resolveOwner(path) {
    var parts = String(path || '').split('.');
    var owner = window;
    for (var i = 0; i < parts.length - 1; i++) {
      if (owner == null) return { fn: undefined, owner: undefined };
      try { owner = owner[parts[i]]; } catch (e) { return { fn: undefined, owner: undefined }; }
    }
    var fn;
    try { fn = owner == null ? undefined : owner[parts[parts.length - 1]]; } catch (e) { fn = undefined; }
    return { fn: fn, owner: owner };
  }

  function readArgs(el, ev) {
    var raw = el.getAttribute('data-args');
    if (!raw) return [];
    var spec;
    try { spec = JSON.parse(raw); } catch (e) { spec = []; }
    if (!Array.isArray(spec)) return [];
    return spec.map(function (a) {
      if (a && typeof a === 'object') {
        if (a.self) return el;
        if (a.value) return el.value;
        if (a.checked) return !!el.checked;
        if (a.event) return ev;
        if (a.id) return document.getElementById(a.id);
      }
      return a;
    });
  }

  var helpers = {
    /* built-in replacements for the tiny statement handlers we used to inline */
    __stop: function (el, ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); },
    __remove: function (el) { if (el && el.parentElement) el.parentElement.remove(); },
    __hide: function (el) {
      var t = document.getElementById(el.getAttribute('data-target') || '');
      if (t) t.style.display = 'none';
    },
    __show: function (el) {
      var t = document.getElementById(el.getAttribute('data-target') || '');
      if (t) t.style.display = '';
    },
    __click: function (el) {
      var t = document.getElementById(el.getAttribute('data-target') || '');
      if (t) t.click();
    }
  };

  function run(el, ev) {
    var name = el.getAttribute('data-fn');
    if (!name) return;
    if (helpers[name]) {
      try { helpers[name].call(el, el, ev); } catch (e) { console.error('[csp] helper failed:', name, e); }
      return;
    }
    var found = resolveOwner(name);
    if (typeof found.fn !== 'function') {
      console.warn('[csp] handler not found:', name);
      return;
    }
    try {
      found.fn.apply(found.owner, readArgs(el, ev));
    } catch (e) {
      console.error('[csp] handler failed:', name, e);
    }
  }

  function onEvent(ev) {
    var el = ev.target && ev.target.closest ? ev.target.closest('[data-fn]') : null;
    if (!el) return;
    if (el.getAttribute('data-ev') !== ev.type) return;
    var needKey = el.getAttribute('data-key');
    if (needKey && ev.key !== needKey) return;
    run(el, ev);
  }

  ['click', 'change', 'input', 'submit', 'keydown'].forEach(function (type) {
    document.addEventListener(type, onEvent, false);
  });

  /* one escape hatch for code that needs the raw event on a non-delegated element */
  window.GLINE_CSP = { run: run };
})();
