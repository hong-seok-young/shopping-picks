// One-product-per-screen viewer for phones / the installed app: swipe left-right between products.
// Reads the page's own cards (section.item), so it works on every list page; tools proxy to the card's own buttons.
// Layout follows a shopping-app product page: app bar, type tabs, big photo, name + price, specs, analysis, reviews, and a fixed buy bar.
(function () {
  var PAGE = location.pathname.split('/').pop() || 'index.html';
  var PREF = 'sp:deck';
  function pref() { try { return localStorage.getItem(PREF); } catch (e) { return null; } }
  function setPref(v) { try { localStorage.setItem(PREF, v); } catch (e) {} }
  // pages whose list itself is the point (cosmetics: ranking tables) open on the list; the viewer only opens when tapped
  var MANUAL = /^cosmetics\.html$/.test(PAGE);
  function wantDeck() {
    if (MANUAL) return false;
    var p = pref();
    if (p === 'off') return false;
    if (p === 'on') return true;
    return matchMedia('(max-width: 760px)').matches || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  }
  var SVG = function (d, w) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 1.9) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var IC = {
    back: SVG('<path d="M15 5l-7 7 7 7"/>', 2.2),
    list: SVG('<path d="M4 6h16M4 12h16M4 18h16"/>', 2),
    heart: SVG('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'),
    cart: SVG('<path d="M5 7h14l-1.3 10.2a2 2 0 0 1-2 1.8H8.3a2 2 0 0 1-2-1.8L5 7z"/><path d="M9 7V6a3 3 0 0 1 6 0v1"/>'),
    memo: SVG('<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>'),
    down: SVG('<path d="M12 5v14M6 13l6 6 6-6"/>', 2),
    x: SVG('<path d="M6 6l12 12M18 6L6 18"/>', 2),
    star: SVG('<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>', 1.8)
  };

  var CSS = '' +
    '.dk{position:fixed;inset:0;z-index:40;background:var(--surface);color:var(--fg);display:flex;flex-direction:column;font-family:var(--body,system-ui,sans-serif);letter-spacing:-.01em}' +
    '.dk[hidden]{display:none}' +
    '.dk-top{flex:none;display:flex;align-items:center;gap:2px;height:calc(52px + env(safe-area-inset-top));padding:env(safe-area-inset-top) 4px 0;background:var(--surface)}' +
    '.dk-top a,.dk-top button{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:4px;min-width:44px;height:44px;padding:0 10px;border:0;background:none;color:var(--fg);font:600 14px/1 var(--display);text-decoration:none;border-radius:12px;cursor:pointer}' +
    '.dk-top svg{width:24px;height:24px}.dk-top .ls svg{width:20px;height:20px}' +
    '.dk-top .t{flex:1;min-width:0;text-align:center;font:700 17px/1.2 var(--display);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.dk-tabs{flex:none;display:flex;overflow-x:auto;scrollbar-width:none;padding:0 8px;border-bottom:1px solid var(--line);background:var(--surface)}.dk-tabs::-webkit-scrollbar{display:none}' +
    '.dk-tabs button{flex:none;display:inline-flex;align-items:center;gap:4px;border:0;background:none;color:var(--muted);font:600 15px/1 var(--display);padding:14px 11px 12px;border-bottom:2.5px solid transparent;cursor:pointer;white-space:nowrap}' +
    '.dk-tabs button svg{width:15px;height:15px}' +
    '.dk-tabs button[aria-pressed="true"]{color:var(--fg);font-weight:800;border-bottom-color:var(--fg)}' +
    '.dk-tabs button.st[aria-pressed="true"]{color:var(--star);border-bottom-color:var(--star)}.dk-tabs button.st[aria-pressed="true"] svg{fill:var(--star)}' +
    '.dk-view{flex:none;display:flex;gap:6px;align-items:center;overflow-x:auto;scrollbar-width:none;padding:10px 12px;border-bottom:1px solid var(--line);background:var(--surface)}.dk-view::-webkit-scrollbar{display:none}' +
    '.dk-view .sep{flex:none;width:1px;height:20px;background:var(--line);margin:0 2px}' +
    '.dk-track{flex:1;min-height:0;display:flex;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;overscroll-behavior-x:contain;scrollbar-width:none;background:var(--bg)}.dk-track::-webkit-scrollbar{display:none}' +
    '.dk-s{flex:0 0 100%;width:100%;min-width:0;scroll-snap-align:start;scroll-snap-stop:always;overflow-y:auto;overscroll-behavior-y:contain;box-sizing:border-box;display:flex;flex-direction:column;gap:8px;padding-bottom:calc(92px + env(safe-area-inset-bottom))}' +
    '.dk-s>*{flex:none}' +
    '.dk-empty{margin:auto;color:var(--muted);font-size:15px;text-align:center;padding:60px 24px}' +
    '.dk-hero{position:relative;background:var(--soft);cursor:zoom-in;border:0;padding:0;display:block;width:100%}' +
    '.dk-hero img{display:block;width:100%;aspect-ratio:1/1;max-height:52vh;object-fit:cover}' +
    '.dk-hero .rk{position:absolute;left:12px;top:12px;background:var(--fg);color:var(--surface);font:800 13px/1 var(--display);padding:7px 10px;border-radius:9px}' +
    '.dk-hero .cnt{position:absolute;right:12px;bottom:12px;background:rgba(0,0,0,.55);color:#fff;font:600 12px/1 var(--display);padding:6px 9px;border-radius:999px}' +
    '.dk-hero .cap{position:absolute;left:12px;bottom:12px;max-width:70%;background:rgba(0,0,0,.55);color:#fff;font:600 12px/1.3 var(--display);padding:6px 9px;border-radius:9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.dk-th{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:10px 16px 0;background:var(--surface);margin-top:-8px}.dk-th::-webkit-scrollbar{display:none}' +
    '.dk-th button{flex:none;width:58px;height:58px;padding:0;border:0;border-radius:10px;overflow:hidden;background:var(--soft);cursor:zoom-in}.dk-th img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.dk-card{background:var(--surface);padding:16px}' +
    '.dk-info{display:flex;flex-direction:column;gap:6px;margin-top:-8px}' +
    '.dk-br{font:600 13.5px/1.3 var(--display);color:var(--muted)}' +
    '.dk-nm{margin:0;font:700 18px/1.4 var(--display);letter-spacing:-.02em;word-break:keep-all;overflow-wrap:anywhere}' +
    '.dk-nm .tag{font:700 11px/1 var(--display);padding:4px 7px;border-radius:6px;margin-left:6px;vertical-align:3px;background:var(--soft);color:var(--muted)}.dk-nm .tag.good{background:var(--good-soft);color:var(--good)}.dk-nm .tag.risk{background:var(--warn-soft);color:var(--warn)}' +
    '.dk-mt{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;font-size:13.5px;color:var(--muted)}' +
    '.dk-mt .pr{font:800 23px/1.2 var(--display);color:var(--fg);letter-spacing:-.03em;margin-right:4px}' +
    '.dk-mt .pr small{font-size:15px;font-weight:700}' +
    '.dk-mt .lv{font-size:12px}' +
    '.dk-memo{width:100%;box-sizing:border-box;font:inherit;font-size:14px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--soft);color:var(--fg);resize:none;margin-top:6px}' +
    '.dk-h{margin:0 0 10px;font:800 16px/1.3 var(--display)}' +
    '.dk-sp{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}' +
    '.dk-sp div{background:var(--soft);border-radius:12px;padding:10px 11px;min-width:0}' +
    '.dk-sp span{display:block;font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.dk-sp b{display:block;font:800 15px/1.3 var(--display);word-break:keep-all;overflow-wrap:anywhere;margin-top:2px}.dk-sp .ok b{color:var(--good)}.dk-sp .warn b,.dk-sp .bad b{color:var(--bad)}' +
    '.dk-v{font-size:14.5px;line-height:1.7;background:var(--soft);border-radius:14px;padding:14px 16px}.dk-v a{color:var(--fg);font-weight:700}' +
    '.dk-v.cz-wrap{background:none;padding:0}' +
    '.dk-rs{font-size:14px;line-height:1.6;background:var(--soft);border-radius:12px;padding:12px 14px;margin:0 0 10px}' +
    '.dk-rv{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}' +
    '.dk-rv li{font-size:14px;line-height:1.6;border:1px solid var(--line);border-radius:12px;padding:12px 14px}' +
    '.dk-rv li>*{margin-right:4px}.dk-rv li b,.dk-rv li .hw{font-weight:700}.dk-rv li .opt,.dk-rv li .o{color:var(--muted);font-size:12.5px}' +
    '.dk .ings{margin:0}.dk .cz-buy{display:none}' +
    '.dk-cta{position:absolute;left:0;right:0;bottom:0;z-index:2;display:flex;align-items:center;gap:6px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:var(--surface);border-top:1px solid var(--line)}' +
    '.dk-cta .ic{flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;width:46px;height:52px;border:0;background:none;color:var(--muted);font:600 10.5px/1 var(--display);border-radius:12px;cursor:pointer;padding:0}' +
    '.dk-cta .ic svg{width:23px;height:23px}' +
    '.dk-cta .ic[aria-pressed="true"]{color:var(--fg)}.dk-cta .ic.st[aria-pressed="true"]{color:var(--brand)}.dk-cta .ic.st[aria-pressed="true"] svg{fill:var(--brand)}' +
    '.dk-cta .ic.ct[aria-pressed="true"] svg{fill:var(--fg);stroke:var(--surface)}' +
    '.dk-cta .buy{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;height:52px;border-radius:14px;background:var(--fg);color:var(--surface);text-decoration:none;font:800 16px/1.2 var(--display);padding:0 12px}' +
    '.dk-cta .buy small{font:600 11.5px/1.2 var(--display);opacity:.75;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.dk-more{position:relative}.dk-more .pop{position:absolute;bottom:60px;left:0;display:flex;flex-direction:column;background:var(--surface);border:1px solid var(--line);border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.15);overflow:hidden;min-width:150px}' +
    '.dk-more .pop[hidden]{display:none}.dk-more .pop button{display:flex;align-items:center;gap:10px;border:0;background:none;padding:14px 16px;font:600 14.5px/1 var(--display);color:var(--fg);cursor:pointer;text-align:left}.dk-more .pop button svg{width:18px;height:18px;color:var(--muted)}' +
    '.dk-more .pop button+button{border-top:1px solid var(--line)}' +
    '.dk-open{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:30;display:inline-flex;align-items:center;gap:6px;font:700 14px/1 var(--display);color:var(--surface);background:var(--fg);border:0;border-radius:999px;padding:14px 18px;box-shadow:0 6px 20px rgba(0,0,0,.22);cursor:pointer}' +
    '.lb{z-index:60!important}html.dk-on .pwa{bottom:calc(88px + env(safe-area-inset-bottom))!important}' +
    '.dk-top .spu{position:static!important;flex:none;box-shadow:none!important;font:700 12px/1 var(--display)!important;color:var(--fg)!important;background:var(--soft)!important;border:0!important;border-radius:999px!important;padding:7px 10px!important;min-width:0;height:auto}';

  function txt(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function storeOf(u) {
    return /musinsa/.test(u) ? '무신사' : /hwahae/.test(u) ? '화해' : /oliveyoung/.test(u) ? '올리브영' : /naver/.test(u) ? '네이버' : /coupang/.test(u) ? '쿠팡' : /29cm/.test(u) ? '29CM' : '판매처';
  }

  function init() {
    var all = [].slice.call(document.querySelectorAll('section.item'));
    if (!all.length) return;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var V = window.spView;

    // groups from the page's own type headers (original DOM order = 종류별)
    var groups = [], cur = null;
    [].forEach.call(document.querySelectorAll('h3.tier, section.item'), function (e) {
      if (e.matches('h3.tier')) { cur = { name: txt(e).replace(/\s*·\s*\d+\s*개\s*$/, '').replace(/\s*\([^)]*\)\s*$/, ''), items: [] }; groups.push(cur); }
      else if (cur) cur.items.push(e);
    });
    all.forEach(function (s) { var g = groups.filter(function (g) { return g.items.indexOf(s) >= 0; })[0]; s._grp = g ? g.name : ''; });
    var filter = { g: -1, star: false };
    var list = [], idx = 0;

    var dk = document.createElement('div'); dk.className = 'dk'; dk.hidden = true;
    var title = document.querySelector('h1') ? txt(document.querySelector('h1')).replace(/\s*\(.*\)\s*$/, '') : document.title;
    dk.innerHTML = '<div class="dk-top"><a href="./" aria-label="목록으로">' + IC.back + '</a><div class="t"></div><button type="button" class="ls" aria-label="전체 목록으로 보기">' + IC.list + '<span class="n"></span></button></div>' +
      '<div class="dk-tabs" role="tablist"></div>' + (V ? '<div class="dk-view"></div>' : '') +
      '<div class="dk-track" tabindex="0" aria-label="상품 넘겨 보기"></div>' +
      '<div class="dk-cta"><button type="button" class="ic st" data-t="star" aria-label="찜">' + IC.heart + '<span>찜</span></button>' +
      '<button type="button" class="ic ct" data-t="cart" aria-label="장바구니">' + IC.cart + '<span>담기</span></button>' +
      '<div class="dk-more"><button type="button" class="ic" data-t="more" aria-label="더보기">' + IC.memo + '<span>메모·정리</span></button>' +
      '<div class="pop" hidden><button type="button" data-t="memo">' + IC.memo + '메모 쓰기</button><button type="button" data-t="low">' + IC.down + '뒤로 미루기</button><button type="button" data-t="del">' + IC.x + '목록에서 빼기</button></div></div>' +
      '<a class="buy" href="#" target="_blank" rel="noopener"><span class="bl">구매하러 가기</span><small></small></a></div>';
    dk.querySelector('.t').textContent = title;
    document.body.appendChild(dk);
    var track = dk.querySelector('.dk-track'), tabs = dk.querySelector('.dk-tabs'), view = dk.querySelector('.dk-view'), num = dk.querySelector('.n'), cta = dk.querySelector('.dk-cta');

    var openBtn = document.createElement('button'); openBtn.type = 'button'; openBtn.className = 'dk-open'; openBtn.textContent = '한 개씩 크게 보기';
    document.body.appendChild(openBtn);
    addEventListener('spstate', function () { if (!dk.hidden) rebuild(null); });
    if (V) V.on(function () { if (!dk.hidden) rebuild(0); });

    function btn(parent, label, on, fn, cls) {
      var b = document.createElement('button'); b.type = 'button'; b.innerHTML = label; if (cls) b.className = cls;
      b.setAttribute('aria-pressed', String(on)); b.onclick = fn; parent.appendChild(b); return b;
    }
    function drawChips() {
      tabs.replaceChildren();
      btn(tabs, '전체', !filter.star && filter.g < 0, function () { filter.g = -1; filter.star = false; rebuild(0); });
      if (groups.length > 1) groups.forEach(function (g, i) { btn(tabs, esc(g.name), !filter.star && filter.g === i, function () { filter.g = i; filter.star = false; rebuild(0); }); });
      btn(tabs, IC.heart + '찜', filter.star, function () { filter.star = !filter.star; rebuild(0); }, 'st');
      var on = tabs.querySelector('[aria-pressed="true"]'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
      if (V && view) {
        view.replaceChildren();
        var seg = document.createElement('div'); seg.className = 'seg'; view.appendChild(seg);
        V.opts.sorts.forEach(function (x) { btn(seg, esc(x.label), V.state.sort === x.k, function () { V.set({ sort: x.k }); }); });
        if (V.opts.filters && V.opts.filters.length) {
          var sp = document.createElement('span'); sp.className = 'sep'; view.appendChild(sp);
          btn(view, '성분 전체', !V.state.f, function () { V.set({ f: '' }); }, 'pill');
          V.opts.filters.forEach(function (x) { btn(view, esc(x.label), V.state.f === x.k, function () { V.set({ f: x.k }); }, 'pill'); });
          var fo = V.state.f && view.querySelector('.pill[aria-pressed="true"]'); if (fo) fo.scrollIntoView({ block: 'nearest', inline: 'center' }); else view.scrollLeft = 0;
        }
      }
    }

    function visible(s) { return !s.classList.contains('is-del') && !s.classList.contains('is-low') && (!filter.star || s.classList.contains('is-star')); }
    function source() {
      var gs = filter.g >= 0 ? [groups[filter.g]] : null;
      if (!V) return gs ? gs[0].items : all.filter(function (s) { return !s.dataset.dup; });
      // with sort/filter options: order inside each type, types stay apart (different uses are not ranked against each other).
      // A product's rank counts every product of its type (the same number the list view shows), hidden ones included.
      var out = [];
      (gs || groups).forEach(function (g) { V.order(g.items).forEach(function (s, i) { s._dkr = i + 1; out.push(s); }); });
      return out;
    }

    function photos(s) { return [].map.call(s.querySelectorAll('.gal button'), function (b) { var im = b.querySelector('img'), sp = b.querySelector('span'); return { src: im ? im.getAttribute('src') : '', alt: im ? im.alt : '', cap: txt(sp) }; }); }
    function rankText(s) {
      // without view options use the card's own rank as built (the list's "전체 순위" tab renumbers the visible .rank)
      var r = V ? s._dkr : (s.dataset.crank || txt(s.querySelector('.rank')));
      if (!r) return '';
      return (groups.length > 1 && s._grp ? s._grp + ' ' : '') + (V && V.state.f ? V.state.f + ' ' : '') + r + '위';
    }
    function slideHTML(s) {
      var brand = txt(s.querySelector('.brand'));
      var name = '', h2 = s.querySelector('h2');
      if (h2) { var c = h2.cloneNode(true); c.querySelectorAll('.rank,.tag,.itools').forEach(function (e) { e.remove(); }); name = c.textContent.trim(); }
      var tags = [].map.call(s.querySelectorAll('h2 .tag'), function (t) { return t.outerHTML; }).join('');
      var metas = [].slice.call(s.querySelectorAll('.meta > span'));
      var price = '', rest = [];
      metas.forEach(function (m, i) {
        if (!price && /원/.test(m.textContent) && m.querySelector('b')) price = m.querySelector('b').textContent.trim().replace(/원$/, '<small>원</small>');
        else rest.push(m.innerHTML.replace('비슷한 체형 후기', '비슷한 체형 후기'));
      });
      var ph = photos(s), rk = rankText(s);
      var out = '';
      if (ph.length) {
        out += '<button type="button" class="dk-hero" data-i="0" aria-label="사진 크게 보기"><img src="' + esc(ph[0].src) + '" alt="' + esc(ph[0].alt) + '">' +
          (rk ? '<span class="rk">' + esc(rk) + '</span>' : '') + (ph[0].cap ? '<span class="cap">' + esc(ph[0].cap) + '</span>' : '') + (ph.length > 1 ? '<span class="cnt">1 / ' + ph.length + '</span>' : '') + '</button>';
        if (ph.length > 1) out += '<div class="dk-th">' + ph.slice(1).map(function (p, i) { return '<button type="button" data-i="' + (i + 1) + '" aria-label="사진 ' + (i + 2) + '"><img src="' + esc(p.src) + '" alt="" loading="lazy"></button>'; }).join('') + '</div>';
      }
      out += '<div class="dk-card dk-info"' + (ph.length ? '' : ' style="margin-top:0"') + '>' + (!ph.length && rk ? '<span class="dk-br" style="color:var(--fg);font-weight:800">' + esc(rk) + '</span>' : '') +
        '<div class="dk-br">' + esc(brand) + '</div><h2 class="dk-nm">' + esc(name) + tags + '</h2>' +
        '<div class="dk-mt">' + (price ? '<span class="pr">' + price + '</span>' : '') + rest.map(function (m) { return '<span>' + m + '</span>'; }).join('') + '</div>' +
        '<textarea class="dk-memo" rows="2" placeholder="메모를 남겨 두세요" hidden></textarea></div>';
      var specs = s.querySelectorAll('.spec');
      if (specs.length) out += '<div class="dk-card"><h3 class="dk-h">한눈에 보기</h3><div class="dk-sp">' + [].map.call(specs, function (p) {
        return '<div class="' + esc(p.className.replace('spec', '').trim()) + '"><span>' + esc(txt(p.querySelector('span'))) + '</span><b>' + esc(txt(p.querySelector('b'))) + '</b></div>';
      }).join('') + '</div></div>';
      var v = s.querySelector('.verdict');
      if (v) out += '<div class="dk-card"><h3 class="dk-h">분석</h3><div class="dk-v' + (v.querySelector('.cz') ? ' cz-wrap' : '') + '">' + v.innerHTML + '</div></div>';
      var ings = s.querySelector('details.ings'); if (ings) out += '<div class="dk-card">' + ings.outerHTML + '</div>';
      var rs = s.querySelector('.revsum'), lis = s.querySelectorAll('ul.rev > li');
      if (rs || lis.length) {
        out += '<div class="dk-card"><h3 class="dk-h">후기</h3>';
        if (rs) out += '<p class="dk-rs">' + esc(txt(rs)) + '</p>';
        if (lis.length) out += window.spRevGroup ? window.spRevGroup(lis) : '<ul class="dk-rv">' + [].map.call(lis, function (li) { return '<li>' + li.innerHTML + '</li>'; }).join('') + '</ul>';
        out += '</div>';
      }
      return out;
    }

    function keyOf(s) { var a = s.querySelector('a.go'); var m = a && a.href.match(/products\/(\d+)/); return m ? m[1] : (a ? a.href : ''); }
    function cartOn(s) { return !!(window.spCart && window.spCart.has && window.spCart.has(keyOf(s))); }
    function syncCta() {
      var s = list[idx];
      cta.style.display = s ? '' : 'none';
      if (!s) return;
      cta.querySelector('[data-t="star"]').setAttribute('aria-pressed', String(s.classList.contains('is-star')));
      var cb = cta.querySelector('[data-t="cart"]');
      var hasCart = !!s.querySelector('.itools button[data-t="cart"]');
      cb.style.display = hasCart ? '' : 'none';
      if (hasCart) cb.setAttribute('aria-pressed', String(cartOn(s) || s.querySelector('.itools button[data-t="cart"]').getAttribute('aria-pressed') === 'true'));
      var go = s.querySelector('a.go'), buy = cta.querySelector('.buy');
      var href = s.dataset.buy || (go ? go.href : '#');
      buy.href = href;
      buy.querySelector('.bl').textContent = s.dataset.buyl || (storeOf(href) + '에서 보기');
      var sm = buy.querySelector('small'); sm.textContent = s.dataset.buys || ''; sm.hidden = !s.dataset.buys;
    }
    function syncMemo(slide, s) {
      var memo = s.querySelector('.imemo'), dm = slide.querySelector('.dk-memo');
      if (!dm) return; var mv = memo ? memo.value : '';
      if (document.activeElement !== dm) dm.value = mv;
      if (mv.trim()) dm.hidden = false;
    }

    function fill(i) {
      var slide = track.children[i]; if (!slide || slide.dataset.on) return;
      var s = list[i]; slide.dataset.on = '1'; slide._h = slideHTML(s); slide.innerHTML = slide._h;
      if (s.querySelector('.gal') && !s.querySelector('.gal button')) setTimeout(function () { if (s.querySelector('.gal button') && list[i] === s) { drain(i); fill(i); } }, 1500);
      syncMemo(slide, s);
      var dm = slide.querySelector('.dk-memo');
      if (dm) dm.addEventListener('input', function () {
        var memo = s.querySelector('.imemo'); if (!memo) return;
        memo.value = this.value; memo.dispatchEvent(new Event('input'));
      });
      slide.addEventListener('click', function (e) {
        var b = e.target.closest('.dk-hero,.dk-th button'); if (!b) return;
        var sb = s.querySelectorAll('.gal button')[+b.dataset.i]; if (sb) sb.click();
      });
    }
    function drain(i) { var slide = track.children[i]; if (slide && slide.dataset.on) { slide.innerHTML = ''; slide._h = ''; delete slide.dataset.on; } }
    // page data changed (prices, sync, tools): redraw only slides whose content changed, keeping where the reader scrolled to
    function refreshSlides() {
      for (var j = 0; j < list.length; j++) {
        var slide = track.children[j]; if (!slide || !slide.dataset.on) continue;
        if (slideHTML(list[j]) === slide._h) { syncMemo(slide, list[j]); continue; }
        var y = slide.scrollTop; drain(j); fill(j); slide.scrollTop = y;
      }
    }

    var pop = cta.querySelector('.pop');
    cta.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; var t = b.dataset.t; var s = list[idx]; if (!s) return;
      if (t === 'more') { pop.hidden = !pop.hidden; return; }
      pop.hidden = true;
      if (t === 'memo') { var slide = track.children[idx]; var dm = slide && slide.querySelector('.dk-memo'); if (dm) { dm.hidden = false; dm.focus(); } return; }
      var sb = s.querySelector('.itools button[data-t="' + t + '"]'); if (sb) sb.click();
      if (t === 'low' || t === 'del') { var keep = idx; rebuild(Math.min(keep, list.length - 2)); return; }
      if (t === 'star' && filter.star) { rebuild(Math.min(idx, list.length - 2)); return; }
      setTimeout(syncCta, 0);
    });
    document.addEventListener('click', function (e) { if (!pop.hidden && !e.target.closest('.dk-more')) pop.hidden = true; });
    addEventListener('spcart', function () { if (!dk.hidden) syncCta(); });

    function around() {
      for (var j = 0; j < list.length; j++) { if (Math.abs(j - idx) <= 2) fill(j); else if (Math.abs(j - idx) > 6) drain(j); }
      num.textContent = list.length ? (idx + 1) + '/' + list.length : '';
      syncCta();
      try { sessionStorage.setItem('sp:deckpos:' + PAGE, JSON.stringify({ g: filter.g, star: filter.star, k: list[idx] ? keyOf(list[idx]) : '' })); } catch (e) {}
    }

    // rebuild(n): show the n-th product of the new list (a tab, sort or filter change starts at 0).
    // rebuild(null): the data underneath changed — keep the product that is on screen, wherever it moved to.
    function rebuild(at) {
      var keep = at === null ? list[idx] : null;
      var next = source().filter(visible);
      if (keep && next.length === list.length && next.every(function (s, j) { return s === list[j]; })) {
        // same products in the same order: nothing moves, just redraw what changed
        drawChips(); refreshSlides(); around(); return;
      }
      if (keep) { var k = next.indexOf(keep); at = k >= 0 ? k : Math.min(idx, next.length - 1); }
      list = next;
      track.replaceChildren();
      if (!list.length) {
        var e = document.createElement('div'); e.className = 'dk-empty'; e.textContent = filter.star ? '찜한 상품이 없어요. 아래 하트를 누르면 여기에 모여요.' : '조건에 맞는 상품이 없어요.'; track.appendChild(e);
      }
      list.forEach(function () { var d = document.createElement('div'); d.className = 'dk-s'; track.appendChild(d); });
      idx = Math.max(0, Math.min(at || 0, list.length - 1));
      drawChips();
      track.scrollLeft = idx * track.clientWidth;
      around();
    }

    var raf = 0, moving = 0;
    function settle() {
      var w = track.clientWidth || 1; var n = Math.max(0, Math.min(list.length - 1, Math.round(track.scrollLeft / w)));
      if (n !== idx && list.length) { idx = n; pop.hidden = true; around(); }
    }
    track.addEventListener('scroll', function () {
      clearTimeout(moving); moving = setTimeout(function () { moving = 0; }, 180);
      if (raf) return;
      raf = setTimeout(function () { raf = 0; settle(); }, 60);
    }, { passive: true });
    // the width changes on rotation / window resize: put the same product back in place (not while a swipe is still moving)
    var lastW = 0;
    addEventListener('resize', function () {
      if (dk.hidden) return; var w = track.clientWidth; if (!w || w === lastW) return; lastW = w;
      if (!moving) track.scrollLeft = idx * w;
    });
    document.addEventListener('keydown', function (e) {
      if (dk.hidden || /TEXTAREA|INPUT/.test((document.activeElement || {}).tagName || '')) return;
      if (document.querySelector('.lb.on')) return;
      if (e.key === 'ArrowRight' && idx < list.length - 1) { track.scrollTo({ left: (idx + 1) * track.clientWidth, behavior: 'smooth' }); }
      if (e.key === 'ArrowLeft' && idx > 0) { track.scrollTo({ left: (idx - 1) * track.clientWidth, behavior: 'smooth' }); }
    });

    function open() {
      dk.hidden = false; openBtn.hidden = true; document.documentElement.style.overflow = 'hidden'; document.documentElement.classList.add('dk-on'); var bd = document.querySelector('.spu'); if (bd && !bd.closest('.dk-top')) dk.querySelector('.dk-top').insertBefore(bd, dk.querySelector('.ls'));
      var at = 0;
      var nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0] || {}).type;
      try {
        // coming back (back button / reload / list ⇄ viewer switch) resumes where you were; arriving fresh starts at the first product
        var p = (resumed || nav === 'back_forward' || nav === 'reload') ? JSON.parse(sessionStorage.getItem('sp:deckpos:' + PAGE) || 'null') : null;
        resumed = true;
        if (p) { filter.g = p.g < groups.length ? p.g : -1; filter.star = !!p.star; var l = source().filter(visible); var k = l.findIndex(function (s) { return keyOf(s) === p.k; }); at = k < 0 ? 0 : k; }
      } catch (e) {}
      rebuild(at);
      document.documentElement.classList.remove('dk-pre');
    }
    var resumed = false;
    function close() { document.documentElement.classList.remove('dk-pre'); dk.hidden = true; openBtn.hidden = false; document.documentElement.style.overflow = ''; document.documentElement.classList.remove('dk-on'); var bd = dk.querySelector('.spu'), ab = document.querySelector('.appbar'); if (bd && ab) ab.insertBefore(bd, ab.querySelector('.ab-cart')); }
    // switching views is one step of history: back returns to the view you came from
    var switched = 0;
    function swap(to) {
      if (switched > 0 && window.spOverlayClosed) { switched--; window.spOverlayClosed(); }
      else if (window.spOverlay) { switched++; window.spOverlay(function () { switched--; to === 'list' ? open() : close(); }); }
      to === 'list' ? close() : open();
    }
    dk.querySelector('.ls').onclick = function () { if (!MANUAL) setPref('off'); swap('list'); };
    openBtn.onclick = function () { if (!MANUAL) setPref('on'); swap('deck'); };
    if (wantDeck()) open(); else close();
    function late() { setTimeout(function () { if (!dk.hidden) rebuild(null); }, 150); }
    if (document.readyState === 'complete') late(); else addEventListener('load', late);
  }

  // start as soon as the cards are parsed (big pages take seconds to finish loading every photo);
  // the page's own load-time scripts (type nav, ★/↓/✕ tools, view bar) are picked up by late() above without moving the reader
  function go() { setTimeout(function () { init(); if (!document.querySelector('section.item')) document.documentElement.classList.remove('dk-pre'); }, 0); }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', go); else go();
})();
