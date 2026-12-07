// Kaydırınca köşeden çıkan sade öneri kartı (7 Aralık 2026, eski Instagram kartının yerine).
// Sayfanın konusuna göre tek bir kart seçer: eSIM/internet -> Airalo, tur/bilet/Asya -> Klook, yoksa sırayla
// Instagram, Airalo, Klook. Oturum başına bir kez çıkar (sessionStorage), kapatılınca 3 gün susar (localStorage).
// Çerez bannerı açıkken beklemez, banner kapanınca çıkar.
(function () {
  var SKEY = 'gz_nudge_shown', LKEY = 'gz_nudge_off';
  try {
    if (sessionStorage.getItem(SKEY)) return;
    if (+localStorage.getItem(LKEY) > Date.now()) return;
  } catch (e) {}

  var IG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none"/></svg>';
  var CARDS = {
    ig: { tag: 'Instagram', title: 'Rotalar önce orada', text: 'Kısa vize notları ve sahadan anlar, her gün.', cta: 'Takip et', href: 'https://www.instagram.com/gezicorn/', rel: 'noopener', icon: IG },
    airalo: { tag: 'Gezicorn önerisi · eSIM', title: 'İnince internetin hazır olsun', text: 'Airalo\'da hesap açarken <b>DEPO1112</b> kodunu yapıştır.', cta: 'Kodu kopyala, Airalo\'yu aç', href: 'https://www.airalo.com/tr', rel: 'sponsored nofollow noopener', code: 'DEPO1112', aff: true },
    klook: { tag: 'Gezicorn önerisi · Tur ve bilet', title: 'Turunu ve biletini önceden ayır', text: 'Tapınak turları, giriş biletleri ve havalimanı transferi tek yerde.', cta: 'Klook\'ta bak', href: 'https://klook.tpk.lv/E7wCjYCm', rel: 'sponsored nofollow noopener', aff: true }
  };

  function pick() {
    var t = ((document.querySelector('h1') || {}).textContent || '') + ' ' + location.pathname;
    if (/esim|e-sim|internet|sim kart|roaming|telefon hatt/i.test(t)) return 'airalo';
    if (/(^|[\s/-])tur(lar[ıi]?|u)?([\s/-]|$)|bilet|angkor|kambo|tayland|bangkok|phuket|vietnam|bali|japonya|tokyo|hong.?kong|asya/i.test(t)) return 'klook';
    var order = ['ig', 'airalo', 'klook'], n = 0;
    try { n = +localStorage.getItem('gz_nudge_n') || 0; localStorage.setItem('gz_nudge_n', n + 1); } catch (e) {}
    return order[n % order.length];
  }

  var shown = false;
  function build() {
    if (shown) return;
    if (document.querySelector('.gz-consent')) { setTimeout(build, 1500); return; }
    shown = true;
    try { sessionStorage.setItem(SKEY, '1'); } catch (e) {}
    var c = CARDS[pick()];
    var el = document.createElement('aside');
    el.className = 'gz-nudge';
    el.setAttribute('aria-label', c.tag);
    el.innerHTML =
      '<button class="gz-nudge-x" type="button" aria-label="Kapat"><svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2" fill="none"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '<span class="gz-nudge-tag">' + (c.icon || '<i></i>') + c.tag + '</span>' +
      '<b class="gz-nudge-title">' + c.title + '</b>' +
      '<p>' + c.text + '</p>' +
      '<a class="gz-nudge-cta" href="' + c.href + '" target="_blank" rel="' + c.rel + '"' + (c.code ? ' data-copy-code="' + c.code + '"' : '') + '>' + c.cta + ' <span aria-hidden="true">→</span></a>' +
      (c.aff ? '<small>Ortaklık bağlantısı, fiyatın değişmez.</small>' : '');
    document.body.appendChild(el);
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('show'); }); });
    function hide(days) {
      el.classList.remove('show');
      setTimeout(function () { el.remove(); }, 350);
      if (days) try { localStorage.setItem(LKEY, Date.now() + days * 864e5); } catch (e) {}
    }
    el.querySelector('.gz-nudge-x').addEventListener('click', function () { hide(3); });
    el.querySelector('.gz-nudge-cta').addEventListener('click', function () {
      if (c.code) { var a = this; a.firstChild.nodeValue = 'Kod kopyalandı, açılıyor '; }
      setTimeout(function () { hide(3); }, 900);
    });
  }

  function onScroll() {
    if (window.scrollY > window.innerHeight * 0.6) {
      window.removeEventListener('scroll', onScroll);
      setTimeout(build, 400);
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
})();
