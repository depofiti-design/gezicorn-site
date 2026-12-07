/* Gezicorn çerez tercihi: gerekli depolama her zaman açık, üçüncü taraf ortak içerik (uçak bileti kutusu) sadece izinle yüklenir.
   Tercih tarayıcıda (localStorage "gz_consent") 12 ay saklanır. Analiz ve reklam çerezi kullanılmıyor. */
(function () {
  var KEY = 'gz_consent', VER = 1, DAYS = 365, banner = null, partnersLoaded = false;

  function read() {
    try { var v = JSON.parse(localStorage.getItem(KEY)); if (v && v.v === VER && v.exp > Date.now()) return v; } catch (e) {}
    return null;
  }
  function write(partners) {
    var v = { v: VER, partners: !!partners, exp: Date.now() + DAYS * 864e5 };
    try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {}
    return v;
  }
  function loadPartners() {
    if (partnersLoaded) return;
    partnersLoaded = true;
    var boxes = document.querySelectorAll('[data-consent-script]');
    for (var i = 0; i < boxes.length; i++) (function (box) {
      var fallback = box.innerHTML, s = document.createElement('script');
      s.async = true; s.charset = 'utf-8'; s.src = box.getAttribute('data-consent-script');
      // Ortak kutu gelmezse ya da boş kalırsa (engelleyici, yavaş ağ) kendi formumuz geri gelir: ziyaretçi hiç boş kutu görmez.
      // Widget içeriği shadow DOM'da olabiliyor; ölçüt sadece yükseklik (boş kutu ~40px, dolu kutu 150px+).
      var restore = function () { if (box.getBoundingClientRect().height < 110) { box.innerHTML = fallback; } };
      s.onerror = function () { box.innerHTML = fallback; };
      box.innerHTML = ''; box.appendChild(s);
      setTimeout(restore, 7000);
    })(boxes[i]);
  }
  // Kendi uçuş arama formumuz: üçüncü taraf betik ve çerez yok, Aviasales'e ortak kodumuzla (Travelpayouts) yönlendirir.
  function iata(v) { var m = /\(([A-Z]{3})\)\s*$/.exec(v || '') || /^\s*([A-Za-z]{3})\s*$/.exec(v || ''); return m ? m[1].toUpperCase() : null; }
  function ddmm(v) { var p = (v || '').split('-'); return p.length === 3 ? p[2] + p[1] : null; }
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (!f.matches || !f.matches('[data-flight-form]')) return;
    e.preventDefault();
    var a = iata(f.from.value), b = iata(f.to.value), d1 = ddmm(f.d1.value), d2 = ddmm(f.d2.value), err = f.querySelector('.gz-fs-err');
    var msg = !a || !b ? 'Şehri listeden seç ya da 3 harfli havalimanı kodunu yaz (ör. BKK).' : !d1 ? 'Gidiş tarihini seç.' : (f.d2.value && f.d2.value < f.d1.value) ? 'Dönüş, gidişten önce olamaz.' : '';
    if (msg) { err.textContent = msg; err.hidden = false; return; }
    err.hidden = true;
    var u = 'https://www.aviasales.com/search/' + a + d1 + b + (d2 || '') + '1';
    window.open('https://tp.media/r?marker=746787&trs=546506&p=4114&campaign_id=100&u=' + encodeURIComponent(u), '_blank', 'noopener');
  });
  function initFlightForms() {
    var t = new Date(), iso = new Date(t.getTime() - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    var fs = document.querySelectorAll('[data-flight-form] input[type=date]');
    for (var i = 0; i < fs.length; i++) fs[i].min = iso;
  }
  // Tavsiye kodlu ortak linkler: tıklanınca kod panoya kopyalanır, kayıtta yapıştırmak yeter.
  function copyCode(c) { try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(c); } catch (e) {} }
  function apply(v) { if (v && v.partners) loadPartners(); }
  function close() { if (banner) { banner.remove(); banner = null; } }

  function choose(partners) {
    var before = read(), wasOn = before && before.partners;
    var v = write(partners);
    close();
    if (wasOn && !partners) { location.reload(); return; }   // izin geri alındı: yüklenmiş üçüncü taraf betiği temizlensin
    apply(v);
  }

  function open() {
    if (banner) return;
    var cur = read();
    banner = document.createElement('div');
    banner.className = 'gz-consent';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-label', 'Çerez tercihleri');
    banner.innerHTML =
      '<div class="cc-txt"><b>Çerez tercihleri</b>' +
      '<p>Site, çalışması için gerekli tarayıcı depolamasını kullanır. Analiz ya da reklam çerezi kullanmıyoruz. ' +
      'Uçak bileti arama kutusu (Travelpayouts) üçüncü taraf çerezi bırakabilir ve yalnızca izin verirsen yüklenir. ' +
      '<a href="/cerez-politikasi/">Ayrıntılar</a></p></div>' +
      '<div class="cc-opts"><label><input type="checkbox" checked disabled> Gerekli</label>' +
      '<label><input type="checkbox" id="ccPartners"' + (cur && cur.partners ? ' checked' : '') + '> Ortak içerik: uçak bileti kutusu</label></div>' +
      '<div class="cc-btns"><button type="button" class="btn yl" data-cc="all">Tümünü kabul et</button>' +
      '<button type="button" class="btn alt" data-cc="save">Seçimi kaydet</button>' +
      '<button type="button" class="btn alt" data-cc="none">Sadece gerekli</button></div>';
    banner.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-cc]') : null;
      if (!t) return;
      var a = t.getAttribute('data-cc');
      if (a === 'all') choose(true);
      else if (a === 'none') choose(false);
      else choose(document.getElementById('ccPartners').checked);
    });
    document.body.appendChild(banner);
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target : null;
    if (!el) return;
    if (el.closest('[data-open-consent]')) { e.preventDefault(); open(); }
    else if (el.closest('[data-accept-partners]')) { e.preventDefault(); choose(true); }
    var cc = el.closest('[data-copy-code]');
    if (cc) copyCode(cc.getAttribute('data-copy-code'));
  });

  window.gzConsent = { open: open, get: read };
  initFlightForms();
  var saved = read();
  if (saved) apply(saved); else open();
})();
