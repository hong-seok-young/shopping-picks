// Shared page chrome: sticky app bar, and (for pages that ship view options) sort + filter used by both the list view and the one-by-one viewer (deck.js).
(function () {
  var PAGE = location.pathname.split('/').pop() || 'index.html';
  var ICON_BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  var ICON_CART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 7h14l-1.3 10.2a2 2 0 0 1-2 1.8H8.3a2 2 0 0 1-2-1.8L5 7z"/><path d="M9 7V6a3 3 0 0 1 6 0v1"/></svg>';
  window.spIcons = { back: ICON_BACK, cart: ICON_CART };

  function cartCount() { try { return Object.keys(JSON.parse(localStorage.getItem('sp:' + (window.spUserNS || '') + 'cart') || '{}')).length; } catch (e) { return 0; } }

  // ---------- view options (sort / filter) ----------
  var optsEl = document.getElementById('view-opts');
  var OPTS = null;
  try { OPTS = optsEl ? JSON.parse(optsEl.textContent) : null; } catch (e) { OPTS = null; }
  var KEY = 'sp:view:' + PAGE;
  var state = { sort: OPTS && OPTS.sorts ? OPTS.sorts[0].k : '', f: '' };
  try { var sv = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (sv && OPTS) { if (OPTS.sorts.some(function (x) { return x.k === sv.sort; })) state.sort = sv.sort; if (!sv.f || OPTS.filters.some(function (x) { return x.k === sv.f; })) state.f = sv.f || ''; } } catch (e) {}
  var subs = [];
  function effOf(s) { if (!s._eff) { try { s._eff = JSON.parse(s.dataset.eff || '{}'); } catch (e) { s._eff = {}; } } return s._eff; }
  function num(s, k) { var v = parseFloat(s.dataset['s' + k.charAt(0).toUpperCase() + k.slice(1)]); return isNaN(v) ? 1e9 : v; }
  function matches(s) {
    if (!state.f) return true;
    if (OPTS.fskip && OPTS.fskip.indexOf(s.dataset.kind) >= 0) return false;
    return (effOf(s)[state.f] || 0) >= (OPTS.fmin || 0);
  }
  function order(items) {
    var out = items.filter(matches);
    out.sort(function (a, b) {
      if (state.f) { var d = (effOf(b)[state.f] || 0) - (effOf(a)[state.f] || 0); if (Math.abs(d) > 1e-6) return d; }
      return num(a, state.sort) - num(b, state.sort);
    });
    out.forEach(function (s, i) { s.dataset.vrank = i + 1; });
    return out;
  }
  function label() {
    var s = OPTS.sorts.filter(function (x) { return x.k === state.sort; })[0];
    var f = OPTS.filters.filter(function (x) { return x.k === state.f; })[0];
    return (f ? f.label + ' 많이 든 순' : s.label);
  }
  window.spView = OPTS ? {
    opts: OPTS, state: state, order: order, label: label,
    set: function (p) { for (var k in p) state[k] = p[k]; try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} subs.forEach(function (fn) { fn(); }); },
    on: function (fn) { subs.push(fn); }
  } : null;

  function appBar() {
    if (PAGE === 'index.html' || document.querySelector('.appbar')) return;
    var h1 = document.querySelector('h1');
    var t = h1 ? h1.textContent.replace(/\s*\(.*\)\s*$/, '').trim() : document.title;
    var bar = document.createElement('div'); bar.className = 'appbar';
    bar.innerHTML = '<a class="ab-back" href="./" aria-label="목록으로">' + ICON_BACK + '</a><div class="ab-t"></div><a class="ab-cart" href="cart.html" aria-label="장바구니">' + ICON_CART + '<i></i></a>';
    bar.querySelector('.ab-t').textContent = t;
    document.body.insertBefore(bar, document.body.firstChild);
    document.documentElement.classList.add('has-appbar');
    var n = function () { var c = cartCount(); bar.querySelector('.ab-cart i').textContent = c ? c : ''; };
    n(); addEventListener('spcart', n); addEventListener('pageshow', n);
    // the login badge (sync.js) goes into the bar instead of floating over it
    var tries = 0, mv = setInterval(function () {
      var b = document.querySelector('body > .spu') || (document.documentElement.classList.contains('dk-on') ? null : document.querySelector('.dk-top .spu'));
      if (b) { bar.insertBefore(b, bar.querySelector('.ab-cart')); clearInterval(mv); }
      else if (++tries > 40) clearInterval(mv);
    }, 100);
  }

  // list view: re-order cards inside each type group and hide the ones the filter drops
  function listView() {
    if (!window.spView) return;
    var tiers = [].slice.call(document.querySelectorAll('h3.tier'));
    var groups = [], cur = null;
    [].forEach.call(document.querySelectorAll('h3.tier, section.item'), function (e) {
      if (e.matches('h3.tier')) { cur = { t: e, items: [] }; groups.push(cur); } else if (cur) cur.items.push(e);
    });
    if (!groups.length) return;
    var bar = document.createElement('div'); bar.className = 'vbar';
    var html = '<div class="row"><span class="lab">정렬</span><div class="seg">' + OPTS.sorts.map(function (x) { return '<button type="button" data-s="' + x.k + '">' + x.label + '</button>'; }).join('') + '</div></div>';
    if (OPTS.filters && OPTS.filters.length) html += '<div class="row"><span class="lab">성분</span><button type="button" class="pill" data-f="">전체</button>' + OPTS.filters.map(function (x) { return '<button type="button" class="pill" data-f="' + x.k + '">' + x.label + '</button>'; }).join('') + '</div>';
    html += '<div class="hint"></div>';
    bar.innerHTML = html;
    var nav = document.querySelector('.catnav');
    (nav || tiers[0]).after(bar);
    if (nav && OPTS.noAll) [].forEach.call(nav.querySelectorAll('button'), function (b) { if (b.textContent === '전체 순위') b.remove(); });
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.s) window.spView.set({ sort: b.dataset.s });
      else if (b.hasAttribute('data-f')) window.spView.set({ f: b.dataset.f });
    });
    function apply() {
      [].forEach.call(bar.querySelectorAll('[data-s]'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.s === state.sort)); });
      [].forEach.call(bar.querySelectorAll('[data-f]'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.f === state.f)); });
      var shown = 0;
      groups.forEach(function (g) {
        var ord = order(g.items), last = g.t;
        g.items.forEach(function (s) { if (ord.indexOf(s) < 0) s.classList.add('v-off'); });
        ord.forEach(function (s) { s.classList.remove('v-off'); last.after(s); last = s; var r = s.querySelector('.rank'); if (r) r.textContent = s.dataset.vrank; });
        g.t.classList.toggle('v-off', !ord.length);
        shown += ord.length;
      });
      var hint = bar.querySelector('.hint');
      hint.textContent = state.f ? (OPTS.fhint || '').replace('{f}', state.f).replace('{n}', shown) : '';
      hint.hidden = !state.f;
    }
    window.spView.on(apply);
    if (nav) nav.addEventListener('click', function () { setTimeout(apply, 0); });
    apply();
  }

  // list cards get the first photo as a thumbnail next to the name, like a store listing
  function thumbs() {
    [].forEach.call(document.querySelectorAll('section.item'), function (s) {
      var head = s.querySelector('.head'), im = s.querySelector('.gal img');
      if (!head || !im || head.querySelector('.thumb')) return;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'thumb'; b.setAttribute('aria-label', '사진 크게 보기');
      b.innerHTML = '<img alt="" loading="lazy" src="' + im.getAttribute('src').replace(/"/g, '&quot;') + '">';
      b.onclick = function () { var g = s.querySelector('.gal button'); if (g) g.click(); };
      head.insertBefore(b, head.firstChild);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', appBar); else appBar();
  // after the page's own load-time scripts have built the type tabs
  function late() { setTimeout(listView, 80); setTimeout(thumbs, 120); setTimeout(thumbs, 2500); }
  if (document.readyState === 'complete') late(); else addEventListener('load', late);
})();
