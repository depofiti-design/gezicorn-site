// v9 reels: Remotion şablonu (2 Aralık 2026). Sahne tipleri specs.json'daki "type" alanıyla seçilir.
import React from 'react';
import {
  AbsoluteFill, Sequence, Audio, Img, staticFile, useCurrentFrame, useVideoConfig,
  interpolate, spring, Easing, delayRender, continueRender, random,
} from 'remotion';
import specs from '../specs.json';

export const FPS = 30;
export const C = { ink: '#0B2B2B', teal: '#0F766E', tealD: '#0B4F4A', or: '#F97316', yl: '#FACC15', paper: '#FFFBF5', red: '#DC2626', green: '#16A34A' };
export const F = 'Brico';
export const up = (s) => String(s).toLocaleUpperCase('tr-TR');
export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const fmt = (n) => Math.round(n).toLocaleString('tr-TR');

// ---------- font ----------
let fontReady = false;
export const useFont = () => {
  const [h] = React.useState(() => (fontReady ? null : delayRender('font')));
  React.useEffect(() => {
    if (fontReady) return;
    const f = new FontFace(F, `url(${staticFile('fonts/Bricolage.ttf')})`, { weight: '200 800' });
    f.load().then((ff) => { document.fonts.add(ff); fontReady = true; continueRender(h); });
  }, []);
};

// ---------- zamanlama ----------
export const timing = (al, nScenes, total) => {
  const st = al.ranges.map((r, i) => (i === 0 ? 0 : al.start[r[0]] - 0.12));
  return st.map((s, i) => [Math.round(s * FPS), Math.round((i + 1 < nScenes ? st[i + 1] : total / FPS) * FPS)]);
};
export const words = (al) => {
  const out = []; let cur = null;
  for (let i = 0; i < al.chars.length; i++) {
    const ch = al.chars[i];
    if (/\s/.test(ch)) { if (cur) { out.push(cur); cur = null; } continue; }
    if (!cur) cur = { w: '', s: al.start[i], e: al.end[i] };
    cur.w += ch; cur.e = al.end[i];
  }
  if (cur) out.push(cur);
  // TTS için yazılan "gezicorn nokta kom'da" altyazıda "gezicorn.com'da" görünsün
  for (let i = out.length - 2; i > 0; i--) {
    if (/^nokta$/i.test(out[i].w) && /^kom/i.test(out[i + 1].w)) {
      out[i - 1] = { w: out[i - 1].w + '.' + out[i + 1].w.replace(/^kom/i, 'com'), s: out[i - 1].s, e: out[i + 1].e };
      out.splice(i, 2);
    }
  }
  // TTS için fonetik yazılan "çek inde" altyazıda "check-in'de" görünsün
  for (let i = out.length - 2; i >= 0; i--) {
    const m = /^çek$/i.test(out[i].w) && out[i + 1].w.match(/^in(i|de|e|den)?([^\wçğıöşü]*)$/i);
    if (m) { out[i] = { w: 'check-in' + (m[1] ? "'" + m[1] : '') + m[2], s: out[i].s, e: out[i + 1].e }; out.splice(i + 1, 1); }
  }
  return numify(out);
};
// Altyazıda yazıyla söylenen sayıları rakama çevir ("on üç bin dört yüz liradan" -> "13.400 liradan")
const NV = { bir: 1, iki: 2, üç: 3, dört: 4, beş: 5, altı: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, yirmi: 20, otuz: 30, kırk: 40, elli: 50, altmış: 60, yetmiş: 70, seksen: 80, doksan: 90, yüz: 100, bin: 1000, milyon: 1e6 };
const MONTHS = /^(ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralık)/i;
const splitNum = (w) => {
  const m = w.match(/^([^\wçğıöşüÇĞİÖŞÜ]*)([\wçğıöşüÇĞİÖŞÜ']+)([^\wçğıöşüÇĞİÖŞÜ']*)$/);
  if (!m) return null;
  const core = m[2].toLocaleLowerCase('tr-TR').replace(/'/g, '');
  if (NV[core] !== undefined) return { v: NV[core], suf: '', pre: m[1], post: m[3] };
  for (const k of Object.keys(NV).sort((a, b) => b.length - a.length)) {
    if (core.startsWith(k) && core.length - k.length <= 4 && core.length > k.length) {
      const suf = core.slice(k.length);
      if (/^(a|e|ı|i|u|ü|ya|ye|yı|yi|yu|yü|da|de|ta|te|dan|den|tan|ten|ın|in|un|ün|ini|ını|unu|ünü|ü|u|si|sı|su|sü)$/.test(suf)) return { v: NV[k], suf, pre: m[1], post: m[3] };
    }
  }
  return null;
};
const last0 = (r) => r[r.length - 1];
const numify = (ws) => {
  const out = [];
  for (let i = 0; i < ws.length; i++) {
    const lw = ws[i].w.toLocaleLowerCase('tr-TR');
    if (lw === 'yüzde' && i + 1 < ws.length && splitNum(ws[i + 1].w)) {
      out.push({ ...ws[i], w: '%' }); continue;
    }
    const run = [];
    let j = i;
    while (j < ws.length) {
      const p = splitNum(ws[j].w);
      if (!p) break;
      // "doksan yüz seksen": onluk + yüz geçersiz Türkçe sayı, iki ayrı sayıdır
      if (p.v === 100 && run.length && run[run.length - 1].v >= 10 && run[run.length - 1].v < 100) break;
      run.push(p);
      j++;
      if (p.suf || p.post) break;
    }
    const single = run.length === 1;
    const nextWord = j < ws.length ? ws[j].w : '';
    const unit = /^(yıl|ay|gün|hafta|saat|kişi|dakika|ülke)/i.test(nextWord);
    const ok = run.length > 1 || (single && ![1, 2, 5, 100].includes(run[0].v)) || (single && run[0].v !== 100 && !last0(run).suf && (MONTHS.test(nextWord) || unit));
    // "iki yaş altı", "sıfırın altı": burada "altı" sayı değil, "aşağısı" anlamında
    const prevWord = i > 0 ? ws[i - 1].w.toLocaleLowerCase('tr-TR') : '';
    const altiBelow = single && run[0].v === 6 && /^altı/.test(ws[i].w.toLocaleLowerCase('tr-TR')) && /^(yaş|yaşın|ay|ayın|sıfır|sıfırın|seviye|sınır|limit)/.test(prevWord);
    if (!run.length || !ok || altiBelow) { out.push(ws[i]); continue; }
    let total = 0, cur = 0;
    for (const p of run) {
      if (p.v === 100) cur = (cur || 1) * 100;
      else if (p.v >= 1000) { total += (cur || 1) * p.v; cur = 0; }
      else cur += p.v;
    }
    total += cur;
    const last = run[run.length - 1];
    const year = run[0].v === 2 && run[1] && run[1].v === 1000 && total < 2100;
    const txt = (year ? String(total) : total.toLocaleString('tr-TR')) + (last.suf ? "'" + last.suf : '');
    const prevPct = out.length && out[out.length - 1].w === '%';
    if (prevPct) { const pc = out.pop(); out.push({ w: run[0].pre + '%' + txt + last.post, s: pc.s, e: ws[j - 1].e }); }
    else if (txt === '180' && out.length && out[out.length - 1].w === '90') { const pv = out.pop(); out.push({ w: '90/180' + last.post, s: pv.s, e: ws[j - 1].e }); }
    else out.push({ w: run[0].pre + txt + last.post, s: ws[i].s, e: ws[j - 1].e });
    i = j - 1;
  }
  return out;
};
// Kullanıcı 23 Ara 2026: "gezicorn.com" altyazıda eksik/bölünmüş/kesik çıkmasın, tek parça ve kendi satırında görünsün.
export const isSite = (w) => /gezicorn\.com/i.test(w);
export const capTxt = (w) => (isSite(w) ? w.replace(/gezicorn\.com/i, 'gezicorn.com') : up(w));
export const chunks = (ws) => {
  const out = []; let cur = [];
  ws.forEach((w, i) => {
    if (isSite(w.w) && cur.length) { out.push(cur); cur = []; }
    cur.push(w);
    const len = cur.map((x) => x.w).join(' ').length;
    if (isSite(w.w) || cur.length >= 4 || len > 22 || /[.,:!?]$/.test(w.w) || i === ws.length - 1) { out.push(cur); cur = []; }
  });
  return out;
};

// ---------- ortak parçalar ----------
const useIn = (delay = 0, cfg = { damping: 13, mass: 0.7 }) => {
  const f = useCurrentFrame();
  return spring({ frame: f - delay, fps: FPS, config: cfg });
};
const Outro = ({ dur, children }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [dur - 7, dur], [1, 0], clamp);
  const y = interpolate(f, [dur - 7, dur], [0, -60], { ...clamp, easing: Easing.in(Easing.cubic) });
  return <AbsoluteFill style={{ opacity: o, transform: `translateY(${y}px)` }}>{children}</AbsoluteFill>;
};
const Stage = ({ children }) => (
  <div style={{ position: 'absolute', left: 70, right: 70, top: 250, height: 980, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', fontFamily: F }}>{children}</div>
);
const Pill = ({ children, bg = C.yl, fg = C.ink, size = 40, rot = -2, s = 1 }) => (
  <div style={{ background: bg, color: fg, fontWeight: 800, fontSize: size, padding: '12px 30px', borderRadius: 18, border: `5px solid ${C.ink}`, boxShadow: `8px 8px 0 ${C.ink}`, transform: `rotate(${rot}deg) scale(${s})`, letterSpacing: 1 }}>{children}</div>
);
const Card = ({ children, style }) => (
  <div style={{ background: C.paper, color: C.ink, borderRadius: 34, border: `6px solid ${C.ink}`, boxShadow: `14px 14px 0 ${C.ink}`, ...style }}>{children}</div>
);
const Float = ({ src, x, y, w, rot = 0, d = 0 }) => {
  const f = useCurrentFrame();
  const s = spring({ frame: f - d, fps: FPS, config: { damping: 10 } });
  return <Img src={staticFile(`img/${src}`)} style={{ position: 'absolute', left: x, top: y, width: w, transform: `translateY(${Math.sin((f + d * 7) / 18) * 14}px) rotate(${rot + Math.sin(f / 30) * 4}deg) scale(${s})`, filter: 'drop-shadow(0 24px 30px rgba(0,0,0,.35))' }} />;
};
const Check = ({ x = false }) => (
  <div style={{ width: 74, height: 74, borderRadius: 20, background: x ? C.red : C.green, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
    <svg width="40" height="40" viewBox="0 0 40 40">{x
      ? <path d="M9 9 L31 31 M31 9 L9 31" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
      : <path d="M7 21 L16 30 L33 10" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" />}</svg>
  </div>
);

// ---------- sahneler ----------
const Hook = ({ s, dur }) => {
  const f = useCurrentFrame();
  const shake = f > 14 && f < 22 ? Math.sin(f * 3) * 8 : 0;
  const cols = [C.paper, C.yl, C.paper];
  return (
    <Stage>
      <div style={{ transform: `translateX(${shake}px)`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
        {s.lines.map((l, i) => {
          const p = spring({ frame: f - i * 6, fps: FPS, config: { damping: 9, mass: 0.6 } });
          const big = i === s.lines.length - 1;
          return (
            <div key={i} style={{ fontWeight: 800, fontSize: l.length > 11 ? 112 : 150, lineHeight: 1.02, color: big ? C.ink : cols[i % 3], background: big ? C.yl : 'transparent', padding: big ? '6px 30px 14px' : 0, borderRadius: 22, border: big ? `6px solid ${C.ink}` : 'none', boxShadow: big ? `12px 12px 0 ${C.ink}` : 'none', transform: `scale(${p}) rotate(${(1 - p) * (i % 2 ? 8 : -8)}deg)`, textShadow: big ? 'none' : `6px 6px 0 ${C.ink}`, textAlign: 'center', marginTop: big ? 18 : 0 }}>{l}</div>
          );
        })}
        {s.sub && <div style={{ marginTop: 40, opacity: interpolate(f, [18, 26], [0, 1], clamp) }}><Pill bg={C.or} fg="#fff" size={50} rot={2}>{s.sub}</Pill></div>}
      </div>
    </Stage>
  );
};

const Countdown = ({ s, dur }) => {
  const f = useCurrentFrame();
  const days = [24, 25, 26, 27, 28, 29, 30, 31];
  const idx = Math.min(days.length - 1, Math.floor(f / 3));
  const flip = (f % 3) / 3;
  const done = idx === days.length - 1;
  const stamp = spring({ frame: f - days.length * 3 - 4, fps: FPS, config: { damping: 8 } });
  return (
    <Stage>
      <Card style={{ width: 640, overflow: 'hidden', transform: `rotate(-2deg)` }}>
        <div style={{ background: C.red, color: '#fff', fontWeight: 800, fontSize: 70, textAlign: 'center', padding: '20px 0', borderBottom: `6px solid ${C.ink}` }}>{s.month}</div>
        <div style={{ height: 470, display: 'flex', alignItems: 'center', justifyContent: 'center', perspective: 900 }}>
          <div style={{ fontWeight: 800, fontSize: 330, color: done ? C.red : C.ink, transform: done ? 'none' : `rotateX(${flip * 70}deg)`, transformOrigin: 'top' }}>{days[idx]}</div>
        </div>
      </Card>
      <div style={{ position: 'absolute', top: 620, transform: `scale(${2.4 - 1.4 * stamp}) rotate(-12deg)`, opacity: stamp > 0.02 ? 1 : 0 }}>
        <div style={{ border: `10px solid ${C.red}`, color: C.red, fontWeight: 800, fontSize: 96, padding: '6px 40px', borderRadius: 20, background: 'rgba(255,251,245,.92)', letterSpacing: 4 }}>{s.label}</div>
      </div>
    </Stage>
  );
};

const NumberSc = ({ s, dur }) => {
  const f = useCurrentFrame();
  const lab = useIn(0);
  if (s.text) {
    const p = useIn(8, { damping: 9 });
    return (
      <Stage>
        <div style={{ transform: `scale(${lab})`, marginBottom: 50 }}><Pill size={52}>{s.label}</Pill></div>
        <Card style={{ padding: '60px 50px', transform: `scale(${p}) rotate(2deg)` }}>
          <div style={{ fontWeight: 800, fontSize: 96, textAlign: 'center', lineHeight: 1.05 }}>{s.text}</div>
        </Card>
        {s.badge && <div style={{ marginTop: 50, transform: `scale(${p})` }}><Pill bg={C.red} fg="#fff" size={58} rot={-3}>{s.badge}</Pill></div>}
      </Stage>
    );
  }
  const t = interpolate(f, [8, Math.min(dur - 12, 8 + 40)], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const v = s.from + (s.to - s.from) * t;
  const badge = spring({ frame: f - 52, fps: FPS, config: { damping: 8 } });
  const showFrom = s.from > 0;
  const big = `${s.prefix || ''}${fmt(v)}`;
  return (
    <Stage>
      <div style={{ transform: `scale(${lab})`, marginBottom: 46 }}><Pill size={big.length > 7 ? 44 : 48}>{s.label}</Pill></div>
      {showFrom && <div style={{ fontWeight: 700, fontSize: 70, color: 'rgba(255,251,245,.75)', textDecoration: t > 0.5 ? 'line-through' : 'none', textDecorationColor: C.red, textDecorationThickness: 8, marginBottom: 8, opacity: interpolate(f, [0, 8], [0, 1], clamp) }}>{fmt(s.from)} {s.unit}</div>}
      {showFrom && <svg width="90" height="90" viewBox="0 0 90 90" style={{ opacity: interpolate(f, [6, 14], [0, 1], clamp), marginBottom: 6 }}><path d="M45 8 V70 M20 48 L45 76 L70 48" stroke={s.to < s.from ? C.green : C.or} strokeWidth="12" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 20 }}>
        <div style={{ fontWeight: 800, fontSize: big.length > 6 ? 190 : 230, color: C.yl, textShadow: `9px 9px 0 ${C.ink}`, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{big}</div>
        {s.unit && <div style={{ fontWeight: 800, fontSize: 84, color: C.paper, textShadow: `5px 5px 0 ${C.ink}` }}>{s.unit}</div>}
      </div>
      {s.badge && <div style={{ marginTop: 50, transform: `scale(${badge})` }}><Pill bg={C.red} fg="#fff" size={58} rot={-3}>{s.badge}</Pill></div>}
      {s.note && <div style={{ position: 'absolute', bottom: -10, fontSize: 30, color: 'rgba(255,251,245,.7)', fontWeight: 500 }}>{s.note}</div>}
    </Stage>
  );
};

const Receipt = ({ s, dur }) => {
  const f = useCurrentFrame();
  const slide = interpolate(f, [0, 14], [-700, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
  const per = Math.max(8, Math.min(22, (dur * 0.55) / s.rows.length));
  const totalAt = 14 + s.rows.length * per;
  const tot = spring({ frame: f - totalAt, fps: FPS, config: { damping: 11 } });
  const st = spring({ frame: f - totalAt - 18, fps: FPS, config: { damping: 7 } });
  const zig = 'polygon(0 0,100% 0,100% calc(100% - 22px),' + Array.from({ length: 21 }, (_, i) => `${100 - i * 5}% ${i % 2 ? '100%' : 'calc(100% - 22px)'}`).join(',') + ')';
  return (
    <Stage>
      <div style={{ width: 860, height: 26, background: C.ink, borderRadius: 13, position: 'absolute', top: 60, zIndex: 2 }} />
      <div style={{ width: 800, position: 'absolute', top: 72, overflow: 'hidden', height: 1000 }}>
        <div style={{ transform: `translateY(${slide}px)`, background: C.paper, clipPath: zig, padding: '50px 54px 80px', fontFamily: F, color: C.ink, boxShadow: '0 30px 60px rgba(0,0,0,.3)' }}>
          <div style={{ textAlign: 'center', fontWeight: 800, fontSize: 40, letterSpacing: 2 }}>{s.head}</div>
          <div style={{ borderTop: `4px dashed ${C.ink}`, margin: '26px 0' }} />
          {s.rows.map((r, i) => {
            const o = interpolate(f, [14 + i * per, 20 + i * per], [0, 1], clamp);
            return (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 44, fontWeight: 600, margin: '18px 0', opacity: o, transform: `translateX(${(1 - o) * -30}px)` }}>
                <span>{r[0]}</span><span style={{ fontWeight: 800 }}>{r[1]}</span>
              </div>
            );
          })}
          <div style={{ borderTop: `4px dashed ${C.ink}`, margin: '26px 0' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', opacity: tot, transform: `scale(${0.8 + 0.2 * tot})` }}>
            <span style={{ fontSize: 50, fontWeight: 800 }}>TOPLAM</span>
            <span style={{ fontSize: s.total.length > 10 ? 64 : 78, fontWeight: 800, color: C.red }}>{s.total}</span>
          </div>
        </div>
      </div>
      <div style={{ position: 'absolute', top: 640, right: 10, opacity: st > 0.02 ? 1 : 0, transform: `scale(${2.2 - 1.2 * st}) rotate(-14deg)` }}>
        <div style={{ border: `9px solid ${C.red}`, color: C.red, fontWeight: 800, fontSize: 70, padding: '4px 28px', borderRadius: 16, background: 'rgba(255,251,245,.85)' }}>{s.stamp}</div>
      </div>
    </Stage>
  );
};

const Versus = ({ s, dur }) => {
  const f = useCurrentFrame();
  const l = spring({ frame: f, fps: FPS, config: { damping: 13 } });
  const r = spring({ frame: f - 10, fps: FPS, config: { damping: 13 } });
  const vs = spring({ frame: f - 18, fps: FPS, config: { damping: 7 } });
  const d = spring({ frame: f - 30, fps: FPS, config: { damping: 9 } });
  const box = (x, hl, p, from) => (
    <Card style={{ width: 430, padding: '44px 20px', textAlign: 'center', background: hl ? C.or : C.paper, color: hl ? '#fff' : C.ink, transform: `translateX(${(1 - p) * from}px) rotate(${hl ? 2 : -2}deg)` }}>
      <div style={{ fontWeight: 800, fontSize: x.k.length > 8 ? 40 : 60, opacity: 0.9 }}>{x.k}</div>
      <div style={{ fontWeight: 800, fontSize: x.v.length > 7 ? 64 : 84, marginTop: 14 }}>{x.v}</div>
    </Card>
  );
  return (
    <Stage>
      <div style={{ display: 'flex', gap: 40, alignItems: 'center' }}>{box(s.left, false, l, -900)}{box(s.right, true, r, 900)}</div>
      <div style={{ position: 'absolute', top: 400, width: 140, height: 140, borderRadius: 70, background: C.yl, border: `6px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 58, color: C.ink, transform: `scale(${vs}) rotate(${(1 - vs) * 180}deg)` }}>VS</div>
      <div style={{ marginTop: 90, transform: `scale(${d})` }}><Pill bg={C.red} fg="#fff" size={66} rot={-2}>{s.diff}</Pill></div>
    </Stage>
  );
};

const Bars = ({ s, dur }) => {
  const f = useCurrentFrame();
  const max = Math.max(...s.items.map((x) => x[2]));
  const per = Math.max(10, (dur * 0.8) / s.items.length);
  const t = useIn(0);
  return (
    <Stage>
      <div style={{ transform: `scale(${t})`, marginBottom: 40 }}><Pill size={44}>{s.title}</Pill></div>
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 22 }}>
        {s.items.map((it, i) => {
          const st = i * per;
          const p = interpolate(f, [st, st + 16], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
          const last = i === s.items.length - 1;
          const w = 40 + (it[2] / max) * 520;
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 18, opacity: interpolate(f, [st - 2, st + 4], [0, 1], clamp) }}>
              <div style={{ width: 92, height: 92, borderRadius: 18, background: last ? C.red : C.paper, color: last ? '#fff' : C.ink, border: `5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: it[0].length > 2 ? 30 : 38, flexShrink: 0 }}>{it[0]}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 36, color: C.paper, marginBottom: 6 }}>{it[1]}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ height: 50, width: w * p, background: last ? C.red : C.yl, borderRadius: 12, border: `4px solid ${C.ink}`, boxShadow: `5px 5px 0 ${C.ink}` }} />
                  <div style={{ fontWeight: 800, fontSize: last ? 52 : 42, color: last ? C.yl : C.paper, fontVariantNumeric: 'tabular-nums', textShadow: `4px 4px 0 ${C.ink}` }}>{fmt(it[2] * p)}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {s.note && <div style={{ marginTop: 30, fontSize: 28, color: 'rgba(255,251,245,.7)', fontWeight: 500, textAlign: 'center' }}>{s.note}</div>}
    </Stage>
  );
};

const List = ({ s, dur }) => {
  const f = useCurrentFrame();
  const t = useIn(0);
  const per = Math.max(10, (dur * 0.75) / s.items.length);
  const many = s.items.length > 4;
  return (
    <Stage>
      <div style={{ transform: `scale(${t})`, marginBottom: 44 }}><Pill size={52} bg={s.x ? C.red : C.yl} fg={s.x ? '#fff' : C.ink}>{s.title}</Pill></div>
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: many ? 18 : 28 }}>
        {s.items.map((it, i) => {
          const p = spring({ frame: f - 6 - i * per, fps: FPS, config: { damping: 12 } });
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 22, transform: `translateX(${(1 - p) * 1000}px)`, background: C.paper, border: `5px solid ${C.ink}`, borderRadius: 26, padding: many ? '16px 22px' : '24px 26px', boxShadow: `8px 8px 0 ${C.ink}` }}>
              <Check x={s.x} />
              <div style={{ fontWeight: 700, fontSize: many ? 42 : 48, color: C.ink, lineHeight: 1.15 }}>{it}</div>
            </div>
          );
        })}
      </div>
    </Stage>
  );
};

const Myth = ({ s, dur }) => {
  const f = useCurrentFrame();
  const a = useIn(0);
  const strike = interpolate(f, [16, 26], [0, 1], clamp);
  const mid = Math.max(24, Math.round(dur * 0.45));
  const b = spring({ frame: f - mid, fps: FPS, config: { damping: 10 } });
  return (
    <Stage>
      <Card style={{ width: '100%', padding: '40px 40px 50px', transform: `scale(${a}) rotate(-2deg)`, opacity: 1 - b * 0.35, display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
        <Pill bg={C.red} fg="#fff" size={44} rot={-3}>YANLIŞ</Pill>
        <div style={{ position: 'relative', marginTop: 30, fontWeight: 700, fontSize: 60, lineHeight: 1.15 }}>
          “{s.wrong}”
          <div style={{ position: 'absolute', left: 0, top: '50%', height: 12, width: `${strike * 100}%`, background: C.red, borderRadius: 6, transform: 'rotate(-3deg)' }} />
        </div>
      </Card>
      <Card style={{ width: '100%', marginTop: 44, padding: '40px 40px 50px', background: C.green, color: '#fff', transform: `translateY(${(1 - b) * 900}px) rotate(1.5deg)`, opacity: f < mid ? 0 : 1, display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
        <Pill bg={C.yl} size={44} rot={2}>DOĞRUSU</Pill>
        <div style={{ marginTop: 30, fontWeight: 800, fontSize: 66, lineHeight: 1.12 }}>{s.right}</div>
      </Card>
    </Stage>
  );
};

const Stamp = ({ s, dur }) => {
  const f = useCurrentFrame();
  const p = useIn(0);
  const st = spring({ frame: f - 18, fps: FPS, config: { damping: 7 } });
  const shake = f >= 22 && f < 30 ? Math.sin(f * 4) * 10 : 0;
  return (
    <Stage>
      <div style={{ transform: `translateX(${shake}px) scale(${p})`, position: 'relative' }}>
        <Img src={staticFile('img/passport.webp')} style={{ width: 560, filter: 'drop-shadow(0 30px 40px rgba(0,0,0,.4))' }} />
        <div style={{ position: 'absolute', left: '50%', top: '46%', opacity: st > 0.02 ? 1 : 0, transform: `translate(-50%,-50%) scale(${2.6 - 1.6 * st}) rotate(-14deg)` }}>
          <div style={{ border: `11px double ${C.red}`, color: C.red, fontWeight: 800, fontSize: 84, padding: '6px 34px', borderRadius: 22, background: 'rgba(255,251,245,.9)', whiteSpace: 'nowrap', textAlign: 'center' }}>{s.stamp}</div>
        </div>
      </div>
      <div style={{ marginTop: 50, opacity: interpolate(f, [30, 40], [0, 1], clamp) }}><Pill size={s.date.length > 16 ? 38 : 50}>{s.date}</Pill></div>
    </Stage>
  );
};

const Timeline = ({ s, dur }) => {
  const f = useCurrentFrame();
  const per = Math.max(12, (dur * 0.8) / s.items.length);
  const line = interpolate(f, [0, per * (s.items.length - 1) + 10], [0, 1], clamp);
  const gap = s.items.length > 2 ? 250 : 340;
  return (
    <Stage>
      <div style={{ position: 'relative', height: gap * (s.items.length - 1) + 160, width: '100%' }}>
        <div style={{ position: 'absolute', left: 64, top: 60, width: 12, height: gap * (s.items.length - 1) * line, background: C.yl, borderRadius: 6 }} />
        {s.items.map((it, i) => {
          const p = spring({ frame: f - i * per, fps: FPS, config: { damping: 10 } });
          return (
            <div key={i} style={{ position: 'absolute', top: i * gap, left: 0, right: 0, display: 'flex', alignItems: 'center', gap: 34 }}>
              <div style={{ width: 140, height: 140, borderRadius: 70, background: i === s.items.length - 1 ? C.red : C.or, border: `6px solid ${C.ink}`, transform: `scale(${p})`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: 44, flexShrink: 0 }}>{i + 1}</div>
              <Card style={{ flex: 1, padding: '22px 30px', transform: `translateX(${(1 - p) * 700}px)` }}>
                <div style={{ fontWeight: 800, fontSize: 56, color: C.red }}>{it[0]}</div>
                <div style={{ fontWeight: 700, fontSize: 42, marginTop: 4, lineHeight: 1.15 }}>{it[1]}</div>
              </Card>
            </div>
          );
        })}
      </div>
    </Stage>
  );
};

const Scan = ({ s, dur }) => {
  const f = useCurrentFrame();
  const p = useIn(0);
  const y = (Math.sin(f / 9) * 0.5 + 0.5) * 420;
  return (
    <Stage>
      <div style={{ transform: `scale(${p})`, marginBottom: 40 }}><Pill size={42}>{s.label}</Pill></div>
      <div style={{ display: 'flex', gap: 40, transform: `scale(${p})` }}>
        <div style={{ position: 'relative', width: 420, height: 460, border: `6px solid ${C.yl}`, borderRadius: 40, background: 'rgba(255,251,245,.06)' }}>
          <svg width="420" height="460" viewBox="0 0 420 460" style={{ position: 'absolute' }}>
            <ellipse cx="210" cy="200" rx="105" ry="135" stroke={C.paper} strokeWidth="8" fill="none" />
            <path d="M90 440 Q210 330 330 440" stroke={C.paper} strokeWidth="8" fill="none" />
            <circle cx="172" cy="185" r="10" fill={C.paper} /><circle cx="248" cy="185" r="10" fill={C.paper} />
          </svg>
          <div style={{ position: 'absolute', left: 10, right: 10, top: 20 + y, height: 8, background: C.or, boxShadow: `0 0 30px 8px ${C.or}`, borderRadius: 4 }} />
        </div>
        <div style={{ width: 260, height: 460, border: `6px solid ${C.yl}`, borderRadius: 40, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="200" height="260" viewBox="0 0 200 260">{[0, 1, 2, 3, 4, 5].map((i) => (
            <path key={i} d={`M${100 - 20 - i * 14} 230 Q${100 - 20 - i * 14} ${60 - i * 8} 100 ${60 - i * 8} Q${100 + 20 + i * 14} ${60 - i * 8} ${100 + 20 + i * 14} 230`} stroke={C.paper} strokeWidth="7" fill="none" strokeLinecap="round" strokeDasharray="700" strokeDashoffset={interpolate(f, [8 + i * 3, 30 + i * 3], [700, 0], clamp)} />
          ))}</svg>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 24, marginTop: 50 }}>
        {s.items.map((it, i) => {
          const q = spring({ frame: f - 26 - i * 8, fps: FPS, config: { damping: 10 } });
          return <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, transform: `scale(${q})`, background: C.paper, padding: '12px 22px', borderRadius: 20, border: `5px solid ${C.ink}` }}><Check /><span style={{ fontWeight: 800, fontSize: 40, color: C.ink }}>{it}</span></div>;
        })}
      </div>
    </Stage>
  );
};

const Rule = ({ s, dur }) => {
  const f = useCurrentFrame();
  const p = useIn(0);
  const fill = interpolate(f, [10, Math.min(dur - 10, 55)], [0, s.used / s.total], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const over = interpolate(f, [Math.min(dur - 10, 55), Math.min(dur - 4, 70)], [0, 0.04], clamp);
  return (
    <Stage>
      <div style={{ transform: `scale(${p})`, marginBottom: 60, textAlign: 'center' }}><Pill size={40}>{s.label}</Pill></div>
      <div style={{ fontWeight: 800, fontSize: 200, color: C.yl, textShadow: `9px 9px 0 ${C.ink}` }}>{Math.round(fill * s.total)}<span style={{ fontSize: 80, color: C.paper }}> / {s.total} gün</span></div>
      <div style={{ width: 900, height: 110, background: C.paper, border: `6px solid ${C.ink}`, borderRadius: 26, marginTop: 40, overflow: 'hidden', position: 'relative', boxShadow: `10px 10px 0 ${C.ink}` }}>
        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${fill * 100}%`, background: C.teal }} />
        <div style={{ position: 'absolute', left: `${fill * 100}%`, top: 0, bottom: 0, width: `${over * 100}%`, background: C.red }} />
        <div style={{ position: 'absolute', left: '50%', top: -6, bottom: -6, width: 8, background: C.ink }} />
      </div>
      {over > 0.01 && <div style={{ marginTop: 40 }}><Pill bg={C.red} fg="#fff" size={56}>+1 GÜN = KAYITTA</Pill></div>}
    </Stage>
  );
};

const Cta = ({ s, dur }) => {
  const f = useCurrentFrame();
  const p = spring({ frame: f, fps: FPS, config: { damping: 7, mass: 0.8 } });
  const pulse = 1 + Math.sin(f / 5) * 0.03;
  const b = spring({ frame: f - 12, fps: FPS, config: { damping: 10 } });
  return (
    <Stage>
      <div style={{ fontWeight: 800, fontSize: s.big.length > 12 ? 100 : s.big.length > 8 ? 118 : 150, color: C.ink, background: C.yl, padding: '10px 44px 22px', borderRadius: 30, border: `7px solid ${C.ink}`, boxShadow: `14px 14px 0 ${C.ink}`, transform: `scale(${p * pulse}) rotate(-3deg)`, textAlign: 'center' }}>{s.big}</div>
      <div style={{ marginTop: 60, fontWeight: 700, fontSize: 58, color: C.paper, textShadow: `5px 5px 0 ${C.ink}`, opacity: b, transform: `translateY(${(1 - b) * 40}px)`, textAlign: 'center' }}>{s.small}</div>
      {s.comment ? (
        <div style={{ marginTop: 70, transform: `scale(${b})`, display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ background: C.paper, border: `6px solid ${C.ink}`, borderRadius: '40px 40px 40px 8px', padding: '24px 40px', display: 'flex', gap: 16 }}>
            {[0, 1, 2].map((i) => <div key={i} style={{ width: 30, height: 30, borderRadius: 15, background: C.teal, transform: `translateY(${Math.sin((f - i * 4) / 3) * 10}px)` }} />)}
          </div>
          <span style={{ fontWeight: 800, fontSize: 48, color: C.yl }}>💬</span>
        </div>
      ) : (
        <div style={{ marginTop: 70, transform: `scale(${b})` }}><Pill bg={C.or} fg="#fff" size={52} rot={2}>@gezicorn</Pill></div>
      )}
    </Stage>
  );
};

const SCENES = { hook: Hook, countdown: Countdown, number: NumberSc, receipt: Receipt, versus: Versus, bars: Bars, list: List, myth: Myth, stamp: Stamp, timeline: Timeline, scan: Scan, rule: Rule, cta: Cta };
const DECO = { hook: 'plane.webp', countdown: 'ticket.webp', number: 'passport.webp', receipt: 'stampobj.webp', versus: 'globe.webp', bars: 'globe.webp', list: 'suitcase.webp', myth: 'compass.webp', stamp: 'pin.webp', timeline: 'plane.webp', scan: 'phone.webp', rule: 'ticket.webp', cta: 'suitcase.webp' };
const SFX_AT = { receipt: [['ding', 0.75]], stamp: [['hit', 0.65]], countdown: [['hit', 0.55]], versus: [['pop', 0.6]], cta: [['pop', 0.5]] };

// ---------- arka plan, geçiş, altyazı ----------
const Bg = () => {
  const f = useCurrentFrame();
  const blobs = [[C.teal, 200, 300, 520], [C.or, 860, 1500, 420], [C.yl, 900, 400, 300]];
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${C.tealD} 0%, ${C.ink} 70%)`, overflow: 'hidden' }}>
      {blobs.map(([c, x, y, r], i) => (
        <div key={i} style={{ position: 'absolute', left: x + Math.sin(f / (60 + i * 15)) * 120 - r, top: y + Math.cos(f / (70 + i * 10)) * 100 - r, width: r * 2, height: r * 2, borderRadius: r, background: c, opacity: 0.16, filter: 'blur(90px)' }} />
      ))}
      <AbsoluteFill style={{ backgroundImage: 'radial-gradient(rgba(255,251,245,.10) 2px, transparent 2px)', backgroundSize: '46px 46px', backgroundPosition: `${(f * 0.6) % 46}px ${(f * 0.9) % 46}px` }} />
    </AbsoluteFill>
  );
};
const Wipe = () => {
  const f = useCurrentFrame();
  const x = interpolate(f, [0, 10], [-1400, 1400], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', top: -300, left: x, width: 520, height: 2600, background: C.yl, transform: 'rotate(14deg)', boxShadow: `-60px 0 0 ${C.or}` }} />
    </AbsoluteFill>
  );
};
const Captions = ({ al, total }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const cs = React.useMemo(() => chunks(words(al)), [al]);
  const i = cs.findIndex((c, k) => t >= c[0].s - 0.05 && t < (k + 1 < cs.length ? cs[k + 1][0].s - 0.05 : total / FPS));
  if (i < 0) return null;
  const c = cs[i];
  const pf = Math.round((t - c[0].s) * FPS);
  const p = spring({ frame: pf, fps: FPS, config: { damping: 14 } });
  return (
    <div style={{ position: 'absolute', left: 60, right: 60, top: 1290, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '6px 16px', fontFamily: F, transform: `scale(${0.85 + 0.15 * p})` }}>
      {c.map((w, k) => {
        const on = t >= w.s - 0.03;
        const cur = on && t < w.e + 0.05;
        return <span key={k} style={{ fontWeight: 800, fontSize: 64, color: cur ? C.ink : on ? C.paper : 'rgba(255,251,245,.45)', background: cur ? C.yl : 'transparent', padding: '0 10px', borderRadius: 12, textShadow: cur ? 'none' : `4px 4px 0 ${C.ink}`, transform: cur ? 'scale(1.08)' : 'none', whiteSpace: 'nowrap' }}>{capTxt(w.w)}</span>;
      })}
    </div>
  );
};
const Brand = ({ total }) => {
  const f = useCurrentFrame();
  return (
    <>
      <div style={{ position: 'absolute', top: 0, left: 0, height: 12, width: `${(f / total) * 100}%`, background: C.yl }} />
      <div style={{ position: 'absolute', top: 150, left: 70, display: 'flex', alignItems: 'center', gap: 14, fontFamily: F }}>
        <Img src={staticFile('img/globe.webp')} style={{ width: 62 }} />
        <span style={{ fontWeight: 800, fontSize: 42, color: C.paper, letterSpacing: 0.5 }}>gezicorn</span>
      </div>
    </>
  );
};

export const Reel = ({ n, al, aud }) => {
  useFont();
  const { durationInFrames: total } = useVideoConfig();
  const r = specs.reels.find((x) => x.n === n);
  if (!al || !r) return <AbsoluteFill style={{ background: C.ink }} />;
  const tm = timing(al, r.scenes.length, total);
  return (
    <AbsoluteFill style={{ fontFamily: F }}>
      <Bg />
      <Audio src={staticFile('sfx/bed.mp3')} volume={0.07} loop />
      <Audio src={staticFile(`audio/${aud || n}.mp3`)} volume={1} />
      {r.scenes.map((s, i) => {
        const [a, b] = tm[i];
        const dur = b - a;
        const Sc = SCENES[s.type];
        const side = i % 2 ? 'right' : 'left';
        return (
          <React.Fragment key={i}>
            <Sequence from={a} durationInFrames={dur}>
              <Outro dur={dur}>
                {s.type !== 'stamp' && <Float src={DECO[s.type]} x={side === 'left' ? 760 : 40} y={i % 3 === 0 ? 1050 : 250} w={230} rot={side === 'left' ? 12 : -12} d={4} />}
                <Sc s={s} dur={dur} />
              </Outro>
            </Sequence>
            {i > 0 && <Sequence from={a - 5} durationInFrames={12}><Wipe /><Audio src={staticFile('sfx/whoosh.mp3')} volume={0.3} /></Sequence>}
            {(SFX_AT[s.type] || []).map(([fx, at], k) => (
              <Sequence key={k} from={a + Math.round(s.type === 'receipt' ? 14 + s.rows.length * Math.max(8, Math.min(22, (dur * 0.55) / s.rows.length)) : s.type === 'stamp' ? 22 : s.type === 'countdown' ? 28 : s.type === 'versus' ? 18 : 0)} durationInFrames={30}>
                <Audio src={staticFile(`sfx/${fx}.${fx === 'hit' ? 'mp3' : 'wav'}`)} volume={at} />
              </Sequence>
            ))}
            {['list', 'timeline', 'bars'].includes(s.type) && (s.items || []).map((_, k) => {
              const per = s.type === 'list' ? Math.max(10, (dur * 0.75) / s.items.length) : Math.max(s.type === 'bars' ? 10 : 12, (dur * 0.8) / s.items.length);
              return <Sequence key={'p' + k} from={a + Math.round((s.type === 'list' ? 6 : 0) + k * per)} durationInFrames={10}><Audio src={staticFile('sfx/pop.wav')} volume={0.35} /></Sequence>;
            })}
          </React.Fragment>
        );
      })}
      <Sequence from={0} durationInFrames={3}><Audio src={staticFile('sfx/hit.mp3')} volume={0.4} /></Sequence>
      <Captions al={al} total={total} />
      <Brand total={total} />
    </AbsoluteFill>
  );
};
