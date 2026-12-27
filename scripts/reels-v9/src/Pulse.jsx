// v10 "pulse" reel (27 Aralık 2026): referans keşfet videolarından (D:/Gezicorn/referanslar/kesfet-2612/RAPOR.md) kopyalanan dil.
// Lacivert zemin, gerçek 1080p b-roll, whip/zoom geçişleri (kesişen sahneler, hıza bağlı bulanıklık), karaoke kelime altyazı,
// sesle senkron sayaç/çarpı/tik + her olayda SFX. specs.json: layout "pulse", sahneler hook / price / total / mistake / cta.
import React from 'react';
import { AbsoluteFill, Sequence, Audio, Img, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig, interpolate, spring, Easing } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Montserrat';
import specs from '../specs.json';
import { FPS, up, clamp, timing, words } from './Reel';

const { fontFamily: MF } = loadFont('normal', { weights: ['700', '900'], subsets: ['latin', 'latin-ext'] });
const K = { bg: '#0F1330', bg2: '#1B1F48', yl: '#FFD60A', co: '#FF5A4E', gr: '#22C55E', wh: '#FFFFFF', ink: '#0B0B12' };
const W = 1080, H = 1920, TW = 10; // geçiş penceresi (kare), sınırın iki yanına eşit
const sp = (f, d = 0, c = { damping: 11, mass: 0.6 }) => spring({ frame: f - d, fps: FPS, config: c });
const norm = (w) => w.toLocaleLowerCase('tr-TR').replace(/[^a-zçğıöşü0-9]/g, '');
const ease = Easing.inOut(Easing.cubic);
const stroke = (px) => ({ WebkitTextStroke: `${px}px ${K.ink}`, paintOrder: 'stroke fill' });
const fmt = (v, dec) => v.toLocaleString('tr-TR', { minimumFractionDigits: dec, maximumFractionDigits: dec });

// ---------- ses ----------
const Sfx = ({ at, src, v = 0.5 }) => (at < 0 ? null : <Sequence from={Math.round(at)} durationInFrames={45} layout="none"><Audio src={staticFile(`sfx/${src}`)} volume={v} /></Sequence>);

// ---------- zemin ----------
const rnd = (i) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
const Grid = ({ hue = 0, spark = false }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: `radial-gradient(120% 80% at 50% ${30 + 6 * Math.sin(f / 50)}%, ${K.bg2} 0%, ${K.bg} 60%, #070918 100%)` }}>
      <AbsoluteFill style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.05) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,.05) 2px, transparent 2px)', backgroundSize: '90px 90px', backgroundPosition: `0px ${(f * 1.2) % 90}px` }} />
      <div style={{ position: 'absolute', width: 900, height: 900, borderRadius: 450, left: 90 + 160 * Math.sin(f / 70 + hue), top: 300 + 120 * Math.cos(f / 60), background: `radial-gradient(circle, ${hue % 2 ? 'rgba(255,90,78,.22)' : 'rgba(255,214,10,.16)'} 0%, transparent 65%)` }} />
      {spark && [...Array(26)].map((_, i) => { const tw = 0.5 + 0.5 * Math.sin(f / (6 + rnd(i) * 8) + i * 2); const s = 14 + rnd(i + 50) * 26; return (
        <svg key={i} width={s} height={s} viewBox="0 0 20 20" style={{ position: 'absolute', left: rnd(i + 9) * W, top: (rnd(i + 3) * H + f * (0.6 + rnd(i) * 0.8)) % H, opacity: 0.25 + 0.6 * tw, transform: `scale(${0.6 + 0.5 * tw}) rotate(${f * 2 + i * 20}deg)` }}><path d="M10 0L12 8 20 10 12 12 10 20 8 12 0 10 8 8z" fill={i % 3 ? K.yl : K.wh} /></svg>); })}
    </AbsoluteFill>
  );
};

const Broll = ({ s, dur }) => {
  const f = useCurrentFrame();
  const z = (s.zoom || 1) * interpolate(f, [0, dur], [1, 1.08], clamp);
  const flt = s.blur ? 'blur(22px) brightness(.5) saturate(1.1)' : 'saturate(1.18) contrast(1.06) brightness(.93)';
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: K.bg }}>
      <AbsoluteFill style={{ transform: `scale(${s.blur ? z * 1.15 : z})`, transformOrigin: s.origin || '50% 50%', filter: flt }}>
        <OffthreadVideo src={staticFile(`broll/${s.clip}`)} muted trimBefore={Math.round((s.from || 0) * FPS)} style={{ width: W, height: H, objectFit: 'cover' }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(7,9,24,.78) 0%, rgba(7,9,24,0) 38%, rgba(7,9,24,0) 55%, rgba(7,9,24,.75) 100%)' }} />
    </AbsoluteFill>
  );
};

// ---------- parçalar ----------
const Label = ({ txt, at, y = 330, bg = K.yl, fg = K.ink, size = 70, rot = -3 }) => {
  const f = useCurrentFrame(); const k = sp(f, at);
  if (f < at) return null;
  return (
    <div style={{ position: 'absolute', top: y, width: W, display: 'flex', justifyContent: 'center' }}>
      <div style={{ maxWidth: 960, textAlign: 'center', lineHeight: 1.05, fontFamily: MF, fontWeight: 900, fontSize: size, color: fg, background: bg, padding: '14px 34px', border: `7px solid ${K.ink}`, borderRadius: 18, boxShadow: `0 12px 0 ${K.ink}`, transform: `rotate(${rot}deg) scale(${interpolate(k, [0, 1], [0.3, 1])})`, opacity: Math.min(1, k * 2), letterSpacing: 1 }}>{txt}</div>
    </div>
  );
};

const Counter = ({ to, dec = 0, pre = '', at, y = 470, size = 230, dur = 16 }) => {
  const f = useCurrentFrame();
  if (f < at) return null;
  const p = interpolate(f, [at, at + dur], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const bump = 1 + 0.12 * Math.max(0, 1 - Math.abs(f - (at + dur)) / 5);
  const k = sp(f, at);
  return (
    <div style={{ position: 'absolute', top: y, width: W, textAlign: 'center', fontFamily: MF, fontWeight: 900, fontSize: size, lineHeight: 1, color: K.wh, ...stroke(22), textShadow: '0 14px 0 rgba(0,0,0,.45)', transform: `scale(${bump * interpolate(k, [0, 1], [0.5, 1])})` }}>
      {pre}{fmt(to * p, p < 1 && to < 10 ? 2 : dec)}<span style={{ color: K.yl }}> $</span>
    </div>
  );
};
const counterSfx = (at, dur = 16) => [...Array(Math.floor(dur / 2))].map((_, i) => <Sfx key={i} at={at + i * 2} src="tick.wav" v={0.32} />).concat(<Sfx key="d" at={at + dur} src="ding.wav" v={0.5} />);

const Draw = ({ d, at, len = 1400, col = K.wh, w = 22, dur = 14 }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [at, at + dur], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  return <path d={d} fill="none" stroke={col} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - p)} />;
};

const Mark = ({ ok, at, x, y, r = 120 }) => {
  const f = useCurrentFrame(); const k = sp(f, at, { damping: 9, mass: 0.6 });
  if (f < at) return null;
  return (
    <svg width={r * 2} height={r * 2} viewBox="0 0 240 240" style={{ position: 'absolute', left: x - r, top: y - r, transform: `scale(${k}) rotate(${interpolate(k, [0, 1], [-40, 0])}deg)`, filter: `drop-shadow(0 10px 0 ${K.ink})` }}>
      <circle cx="120" cy="120" r="108" fill={ok ? K.gr : K.co} stroke={K.ink} strokeWidth="12" />
      {ok ? <Draw d="M68 124l34 34 72-78" at={at + 2} len={200} w={26} dur={9} /> : <><Draw d="M78 78l84 84" at={at + 2} len={130} w={26} dur={6} /><Draw d="M162 78l-84 84" at={at + 5} len={130} w={26} dur={6} /></>}
    </svg>
  );
};

const shake = (f, at, amp = 18, n = 9) => (f >= at && f < at + n ? amp * (1 - (f - at) / n) : 0);

// ---------- sahneler (yerel kare; t0 = sahnenin gerçek başlangıcı) ----------
const Hook = ({ s, t0, dur }) => {
  const f = useCurrentFrame();
  const sx = shake(f, t0 + 2) * Math.sin(f * 2.7), sy = shake(f, t0 + 2) * Math.cos(f * 3.1);
  const flash = interpolate(f, [t0, t0 + 2, t0 + 9], [0, 0.6, 0], clamp);
  return (
    <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px)` }}>
      {s.clip ? <Broll s={s} dur={dur} /> : <Grid hue={1} spark={s.spark} />}
      {s.art === 'passport' && <PassportArt at={t0 + 1} y={830} col={s.pcol} />}
      {s.art === 'coin' && <CoinArt at={t0 + 1} txt={s.coin} />}
      {s.img && (() => { const k = sp(f, t0 + 1, { damping: 10, mass: 0.8 }); return (
        <Img src={staticFile(`img/${s.img}.webp`)} style={{ position: 'absolute', left: W / 2 - 330, top: 560, width: 660, transform: `scale(${interpolate(k, [0, 1], [2.4, 1])}) rotate(${interpolate(k, [0, 1], [-14, -4]) + 2 * Math.sin(f / 12)}deg)`, opacity: Math.min(1, k * 3), filter: 'drop-shadow(0 30px 40px rgba(0,0,0,.55))' }} />); })()}
      <Label txt={s.label} at={t0 + 4} y={s.clip ? 380 : 280} size={s.lsize || (s.clip ? 120 : s.label.length > 10 ? 112 : 150)} bg={s.clip ? K.yl : K.co} fg={s.clip ? K.ink : K.wh} rot={-4} />
      <AbsoluteFill style={{ background: '#fff', opacity: flash }} />
      <Sfx at={t0} src="hit.mp3" v={0.7} /><Sfx at={t0 + 4} src="pop.wav" v={0.55} />
    </AbsoluteFill>
  );
};

const House = ({ at }) => (
  <svg width="300" height="300" viewBox="0 0 300 300" style={{ position: 'absolute', left: W / 2 - 150, top: 700, filter: 'drop-shadow(0 8px 0 #000)' }}>
    <Draw d="M40 150L150 50l110 100M70 128v122h160V128" at={at} len={900} col={K.yl} w={20} dur={16} />
    <Draw d="M128 250v-62h44v62" at={at + 8} len={200} col={K.yl} w={18} dur={10} />
    <Draw d="M30 268c40-18 80 18 120 0s80-18 120 0" at={at + 12} len={320} col="#38BDF8" w={14} dur={12} />
  </svg>
);

const Price = ({ s, t0, dur, ta }) => (
  <AbsoluteFill>
    <Broll s={s} dur={dur} />
    <Label txt={s.label} at={t0 + 3} />
    <Counter to={s.price} dec={s.dec} pre={s.pre || ''} at={ta} />
    {s.icon === 'house' && <House at={t0 + 4} />}
    <Sfx at={t0 + 3} src="pop.wav" v={0.5} />{counterSfx(ta)}
  </AbsoluteFill>
);

const Total = ({ s, t0, dur, ta }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [ta, ta + 24], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const C2 = 2 * Math.PI * 230;
  return (
    <AbsoluteFill>
      <Broll s={s} dur={dur} />
      <Label txt={s.label} at={t0 + 3} y={250} />
      <svg width="560" height="560" viewBox="0 0 560 560" style={{ position: 'absolute', left: W / 2 - 280, top: 420, transform: 'rotate(-90deg)' }}>
        <circle cx="280" cy="280" r="230" fill="rgba(7,9,24,.55)" stroke="rgba(255,255,255,.18)" strokeWidth="30" />
        <circle cx="280" cy="280" r="230" fill="none" stroke={K.yl} strokeWidth="30" strokeLinecap="round" strokeDasharray={C2} strokeDashoffset={C2 * (1 - p)} />
      </svg>
      <Counter to={s.price} dec={0} at={ta} y={600} size={170} dur={24} />
      <Mark ok at={ta + 26} x={W / 2 + 200} y={460} r={80} />
      <Sfx at={t0 + 3} src="pop.wav" v={0.5} />{counterSfx(ta, 24)}<Sfx at={ta + 26} src="pop.wav" v={0.5} />
    </AbsoluteFill>
  );
};

const Mistake = ({ s, t0, dur, tf, i }) => {
  const f = useCurrentFrame();
  const kx = sp(f, t0 + 1, { damping: 12, mass: 0.7 });
  const src = s.img ? `img/${s.img}.webp` : `img/hf/ikon/${s.icon === 'bag' ? 'bag2' : s.icon}.png`;
  const fixed = f >= tf;
  const sx = shake(f, t0 + 10, 14) * Math.sin(f * 2.9);
  return (
    <AbsoluteFill>
      <Grid hue={i} />
      <div style={{ position: 'absolute', right: -40, top: 160, fontFamily: MF, fontWeight: 900, fontSize: 900, lineHeight: 1, color: 'transparent', WebkitTextStroke: '6px rgba(255,255,255,.07)' }}>{s.k}</div>
      <Label txt={`HATA #${s.k}`} at={t0 + 2} y={250} bg={K.co} fg={K.wh} size={78} />
      <div style={{ position: 'absolute', left: 0, top: 430, width: W, height: 560, display: 'flex', justifyContent: 'center', alignItems: 'center', transform: `translateX(${sx}px)` }}>
        <Img src={staticFile(src)} style={{ maxWidth: 520, maxHeight: 520, transform: `translateY(${10 * Math.sin(f / 14)}px) scale(${interpolate(kx, [0, 1], [0.4, 1])}) rotate(${interpolate(kx, [0, 1], [18, 0]) + 2 * Math.sin(f / 18)}deg)`, filter: `drop-shadow(0 30px 34px rgba(0,0,0,.6)) ${fixed ? '' : 'saturate(.9)'}` }} />
      </div>
      {!fixed && <Mark at={t0 + 10} x={W / 2 + 230} y={880} />}
      {fixed && <Mark ok at={tf} x={W / 2 + 230} y={880} />}
      {!fixed ? <Label txt={s.label} at={t0 + 12} y={1030} bg={K.wh} size={62} rot={2} />
        : <Label txt={`✓ ${s.fix}`} at={tf} y={1030} bg={K.gr} fg={K.wh} size={66} rot={-2} />}
      <Sfx at={t0 + 2} src="pop.wav" v={0.5} /><Sfx at={t0 + 10} src="hit.mp3" v={0.55} /><Sfx at={tf} src="ding.wav" v={0.55} />
    </AbsoluteFill>
  );
};

const Cta = ({ s, t0, sw, A }) => {
  const f = useCurrentFrame();
  const at = (re, d) => { const w = sw.find((x) => re.test(norm(x.w))); return w ? Math.round(w.s * FPS) - A : t0 + d; };
  const a1 = at(/^kaydet/, 6), a2 = at(/^gönder/, 20);
  const e1 = Math.min(a1, t0 + 2), e2 = Math.min(a2, t0 + 7);
  const Ic = ({ a, e, x, children, txt, col }) => { const k = sp(f, e, { damping: 9, mass: 0.6 }); const pu = f >= a ? 0.14 * Math.max(0, 1 - (f - a) / 8) : 0; return f < e ? null : (
    <div style={{ position: 'absolute', left: x - 190, top: 560, width: 380, textAlign: 'center', transform: `scale(${k + pu}) translateY(${6 * Math.sin((f - e) / 10)}px)` }}>
      <div style={{ width: 260, height: 260, margin: '0 auto', borderRadius: 70, background: col, border: `8px solid ${K.ink}`, boxShadow: `0 14px 0 ${K.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{children}</div>
      <div style={{ fontFamily: MF, fontWeight: 900, fontSize: 70, color: K.wh, marginTop: 34, ...stroke(14) }}>{txt}</div>
    </div>); };
  return (
    <AbsoluteFill>
      <Grid hue={2} />
      {s.note && <Label txt={up(s.note)} at={t0 + 2} y={300} bg="rgba(255,255,255,.92)" size={46} rot={0} />}
      <Ic a={a1} e={e1} x={W / 2 - 210} txt="KAYDET" col={K.yl}><svg width="140" height="160" viewBox="0 0 140 160"><path d="M20 10h100v140l-50-36-50 36z" fill={K.ink} /></svg></Ic>
      <Ic a={a2} e={e2} x={W / 2 + 210} txt="GÖNDER" col={K.co}><svg width="160" height="160" viewBox="0 0 160 160"><path d="M10 74L150 12 104 150 78 92z" fill={K.wh} stroke={K.ink} strokeWidth="10" strokeLinejoin="round" /><path d="M78 92l72-80" stroke={K.ink} strokeWidth="10" /></svg></Ic>
      <div style={{ position: 'absolute', top: 1560, width: W, textAlign: 'center', fontFamily: MF, fontWeight: 900, fontSize: 64, color: K.yl, opacity: interpolate(f, [t0 + 8, t0 + 16], [0, 1], clamp) }}>@gezicorn</div>
      <Sfx at={t0 + 2} src="pop.wav" v={0.4} /><Sfx at={e1} src="pop.wav" v={0.5} /><Sfx at={Math.max(e2, e1 + 4)} src="pop.wav" v={0.5} />
    </AbsoluteFill>
  );
};

// ---------- çizimler (v10b, 27 Ara: kullanıcı "kendi video görüntümüz kalitesiz, çizim/animasyon olsun") ----------
const enter = (f, at, c = { damping: 12, mass: 0.8 }) => sp(f, at, c);
const PassportArt = ({ at, x = W / 2, y = 760, w = 430, col = '#7A1E2B', tilt = -6 }) => {
  const f = useCurrentFrame(); const k = enter(f, at); const h = w * 1.4;
  const sh = interpolate(f, [at + 10, at + 34], [-0.6, 1.6], clamp);
  return (
    <div style={{ position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, opacity: Math.min(1, k * 2), filter: 'drop-shadow(0 34px 30px rgba(0,0,0,.55))', transform: `translateY(${interpolate(k, [0, 1], [260, 0]) + 9 * Math.sin(f / 16)}px) rotate(${interpolate(k, [0, 1], [16, tilt]) + 1.5 * Math.sin(f / 21)}deg) scale(${interpolate(k, [0, 1], [0.6, 1])})` }}>
      <svg width={w} height={h} viewBox="0 0 400 560" style={{ position: 'absolute' }}>
        <rect x="10" y="10" width="380" height="540" rx="34" fill={col} stroke={K.ink} strokeWidth="12" />
        <rect x="16" y="16" width="34" height="528" rx="16" fill="rgba(0,0,0,.2)" />
        <g transform="translate(210 190)">
          <Draw d="M0 -82a82 82 0 1 1 0 164a82 82 0 1 1 0-164" at={at + 4} len={540} col="#E9C46A" w={9} dur={16} />
          <Draw d="M0 -82c-46 40-46 124 0 164c46-40 46-124 0-164" at={at + 9} len={380} col="#E9C46A" w={7} dur={14} />
          <Draw d="M-82 0h164M-70 -42h140M-70 42h140" at={at + 12} len={500} col="#E9C46A" w={7} dur={12} />
        </g>
        <text x="210" y="368" textAnchor="middle" fill="#E9C46A" style={{ fontFamily: MF, fontWeight: 900, fontSize: 50, letterSpacing: 4 }}>PASAPORT</text>
        <text x="210" y="410" textAnchor="middle" fill="#E9C46A" opacity=".8" style={{ fontFamily: MF, fontWeight: 700, fontSize: 26, letterSpacing: 6 }}>PASSPORT</text>
        <rect x="182" y="452" width="56" height="38" rx="8" fill="none" stroke="#E9C46A" strokeWidth="6" /><circle cx="210" cy="471" r="9" fill="none" stroke="#E9C46A" strokeWidth="5" />
      </svg>
      <div style={{ position: 'absolute', left: 16, top: 16, right: 16, bottom: 16, borderRadius: 28, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: -200, height: h + 400, width: 120, left: `${sh * 100}%`, background: 'linear-gradient(90deg, transparent, rgba(255,255,255,.35), transparent)', transform: 'rotate(18deg)' }} />
      </div>
    </div>
  );
};

const CoinArt = ({ at, txt = '€20' }) => {
  const f = useCurrentFrame(); const k = enter(f, at, { damping: 9, mass: 0.7 });
  const spin = Math.cos(interpolate(f, [at, at + 26], [0, Math.PI * 4], { ...clamp, easing: Easing.out(Easing.cubic) }));
  return (
    <div style={{ position: 'absolute', left: W / 2 - 300, top: 500, width: 600, height: 600, transform: `translateY(${10 * Math.sin(f / 15)}px) scale(${k}) scaleX(${0.15 + 0.85 * Math.abs(spin)})`, filter: `drop-shadow(0 18px 0 ${K.ink})` }}>
      <svg width="600" height="600" viewBox="0 0 600 600">
        <circle cx="300" cy="300" r="270" fill="#F4B400" stroke={K.ink} strokeWidth="16" />
        <circle cx="300" cy="300" r="215" fill="none" stroke="#B57F00" strokeWidth="12" strokeDasharray="10 16" />
        <text x="300" y={300 + Math.round(Math.min(170, 560 / txt.length) * 0.3)} textAnchor="middle" fill={K.ink} style={{ fontFamily: MF, fontWeight: 900, fontSize: Math.min(170, Math.round(560 / txt.length)) }}>{txt}</text>
      </svg>
    </div>
  );
};

const VisaPage = ({ at, y = 520 }) => {
  const f = useCurrentFrame(); const k = enter(f, at);
  return (
    <div style={{ position: 'absolute', left: W / 2 - 400, top: y, width: 800, height: 560, borderRadius: 26, border: `8px solid ${K.ink}`, boxShadow: `0 16px 0 ${K.ink}`, overflow: 'hidden', background: 'repeating-linear-gradient(35deg, #F7EEDC 0 14px, #F1E4CB 14px 16px)', opacity: Math.min(1, k * 2), transform: `translateY(${interpolate(k, [0, 1], [200, 0])}px) rotate(${interpolate(k, [0, 1], [8, -2])}deg)` }}>
      <div style={{ position: 'absolute', top: 26, left: 40, fontFamily: MF, fontWeight: 900, fontSize: 40, color: '#7A6A4F', letterSpacing: 8 }}>VİZE · VISA</div>
      {[0, 1, 2, 3].map((j) => <div key={j} style={{ position: 'absolute', left: 40, top: 120 + j * 92, width: 300 - j * 40, height: 22, borderRadius: 11, background: 'rgba(122,106,79,.28)' }} />)}
      <div style={{ position: 'absolute', right: 40, bottom: 30, fontFamily: 'monospace', fontSize: 30, color: 'rgba(122,106,79,.55)', letterSpacing: 4 }}>{'<<<<<<<<<<<<<<<<<<<<'}</div>
    </div>
  );
};

const StampTool = ({ ts, x, y }) => {
  const f = useCurrentFrame();
  if (f > ts + 16) return null;
  const ty = interpolate(f, [ts - 14, ts - 5, ts, ts + 3, ts + 16], [-700, -230, 0, 0, -900], { ...clamp, easing: Easing.in(Easing.quad) });
  return (
    <svg width="320" height="420" viewBox="0 0 320 420" style={{ position: 'absolute', left: x - 160, top: y - 380 + ty, filter: 'drop-shadow(0 20px 20px rgba(0,0,0,.5))' }}>
      <circle cx="160" cy="70" r="62" fill="#A0522D" stroke={K.ink} strokeWidth="10" />
      <rect x="132" y="120" width="56" height="150" fill="#8B4513" stroke={K.ink} strokeWidth="10" />
      <rect x="30" y="262" width="260" height="90" rx="14" fill="#3A3A48" stroke={K.ink} strokeWidth="10" />
      <rect x="40" y="350" width="240" height="40" rx="8" fill={K.co} stroke={K.ink} strokeWidth="8" />
    </svg>
  );
};

const Imprint = ({ ts, txt, col, y = 800 }) => {
  const f = useCurrentFrame();
  if (f < ts) return null;
  const sz = Math.min(118, Math.round(1000 / Math.max(6, txt.length)));
  return (
    <>
      <div style={{ position: 'absolute', top: y - 110, width: W, display: 'flex', justifyContent: 'center' }}>
        <div style={{ fontFamily: MF, fontWeight: 900, fontSize: sz, color: col, letterSpacing: 2, whiteSpace: 'nowrap', maxWidth: 900, padding: '18px 40px', border: `14px solid ${col}`, borderRadius: 26, outline: `5px solid ${col}`, outlineOffset: 10, background: 'rgba(255,255,255,.06)', opacity: 0.94, transform: `rotate(-10deg) scale(${interpolate(f, [ts, ts + 5], [1.45, 1], { ...clamp, easing: Easing.out(Easing.back(2)) })})`, mixBlendMode: 'normal', textShadow: '0 0 1px rgba(0,0,0,.3)' }}>{txt}</div>
      </div>
      {[...Array(9)].map((_, j) => { const a = (j / 9) * Math.PI * 2 + 0.4; const d = interpolate(f, [ts, ts + 10], [160, 420 + rnd(j) * 120], { ...clamp, easing: Easing.out(Easing.cubic) }); const r = 10 + rnd(j + 4) * 16; return (
        <div key={j} style={{ position: 'absolute', left: W / 2 + Math.cos(a) * d - r, top: y + Math.sin(a) * d * 0.7 - r, width: r * 2, height: r * 2, borderRadius: r, background: col, opacity: interpolate(f, [ts + 4, ts + 16], [0.9, 0], clamp) }} />); })}
    </>
  );
};

const colOf = (c) => ({ gr: K.gr, yl: K.yl, co: K.co, bl: '#3B82F6' }[c] || c || K.co);

// ---------- yeni sahneler ----------
const Compare = ({ s, t0, wt, i }) => {
  const f = useCurrentFrame();
  const ta = wt(s.at, 8), tb = Math.max(ta + 14, wt(s.at2, 34));
  const mx = Math.max(s.a, s.b);
  const row = (y, yr, v, at, col, fg) => {
    const p = interpolate(f, [at, at + 18], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
    const k = sp(f, at - 8, { damping: 13, mass: 0.7 });
    const bump = 1 + 0.09 * Math.max(0, 1 - Math.abs(f - (at + 18)) / 5);
    return (
      <div style={{ position: 'absolute', left: 70, top: y, width: 940, opacity: Math.min(1, k * 2), transform: `translateX(${interpolate(k, [0, 1], [-160, 0])}px)` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
          <div style={{ fontFamily: MF, fontWeight: 900, fontSize: 54, color: fg, background: col, padding: '4px 20px', border: `6px solid ${K.ink}`, borderRadius: 14, boxShadow: `0 8px 0 ${K.ink}` }}>{yr}</div>
          <div style={{ fontFamily: MF, fontWeight: 900, fontSize: s.fs || 100, color: K.wh, ...stroke(16), textShadow: '0 10px 0 rgba(0,0,0,.4)', transform: `scale(${bump})`, transformOrigin: 'left center', whiteSpace: 'nowrap' }}>{fmt(v * p, s.dec || 0)}<span style={{ color: K.yl, fontSize: 64 }}> {s.unit || 'TL'}</span></div>
        </div>
        <div style={{ marginTop: 18, height: 60, borderRadius: 30, background: 'rgba(255,255,255,.1)', border: `6px solid ${K.ink}`, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${100 * p * v / mx}%`, background: `repeating-linear-gradient(-45deg, ${col} 0 26px, ${col}DD 26px 44px)`, backgroundPosition: `${f * 2}px 0` }} />
        </div>
      </div>
    );
  };
  const td = tb + 20;
  return (
    <AbsoluteFill>
      <Grid hue={i} />
      <Label txt={s.label} at={t0 - 3} y={250} />
      {row(470, s.ya || '2026', s.a, ta, '#E5E7EB', K.ink)}
      {row(760, s.yb || '2027', s.b, tb, K.co, K.wh)}
      {s.diff && <Label txt={s.diff} at={td} y={1060} bg={K.yl} size={74} rot={3} />}
      {counterSfx(ta, 18)}{counterSfx(tb, 18)}{s.diff && <Sfx at={td} src="hit.mp3" v={0.5} />}
    </AbsoluteFill>
  );
};

const Receipt = ({ s, t0, wt, i }) => {
  const f = useCurrentFrame();
  const k = enter(f, t0 - 4);
  const rows = s.lines.map((l, j) => ({ ...l, a: j === 0 ? t0 - 2 : wt(l.at, 10 + j * 14) }));
  const tt = wt(s.totalAt, 50);
  const ph = interpolate(f, [t0 - 4, t0 + 8], [140, 280 + 130 * rows.length + 250], { ...clamp, easing: Easing.out(Easing.cubic) });
  const p = enter(f, tt, { damping: 9, mass: 0.6 });
  return (
    <AbsoluteFill>
      <Grid hue={i} />
      <Label txt={s.label} at={t0 - 3} y={230} />
      <div style={{ position: 'absolute', left: W / 2 - 430, top: 410, width: 860, height: 46, borderRadius: 23, background: '#2A2E5C', border: `7px solid ${K.ink}`, zIndex: 2 }} />
      <div style={{ position: 'absolute', left: W / 2 - 390, top: 432, width: 780, height: ph, overflow: 'hidden', transform: `rotate(${interpolate(k, [0, 1], [3, -1.5])}deg)`, transformOrigin: '50% 0%' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, minHeight: 200, padding: '40px 46px 70px', background: '#FFFDF7', borderLeft: `7px solid ${K.ink}`, borderRight: `7px solid ${K.ink}`, clipPath: 'polygon(0 0,100% 0,100% calc(100% - 22px),95% 100%,90% calc(100% - 22px),85% 100%,80% calc(100% - 22px),75% 100%,70% calc(100% - 22px),65% 100%,60% calc(100% - 22px),55% 100%,50% calc(100% - 22px),45% 100%,40% calc(100% - 22px),35% 100%,30% calc(100% - 22px),25% 100%,20% calc(100% - 22px),15% 100%,10% calc(100% - 22px),5% 100%,0 calc(100% - 22px))' }}>
          <div style={{ fontFamily: MF, fontWeight: 900, fontSize: 46, color: '#6B7280', letterSpacing: 6, textAlign: 'center', marginBottom: 26 }}>{s.head || 'MAKBUZ'}</div>
          {rows.map((r, j) => { if (f < r.a) return null; const q = enter(f, r.a, { damping: 14, mass: 0.6 }); return (
            <div key={j} style={{ display: 'flex', justifyContent: 'space-between', fontFamily: MF, fontWeight: 900, fontSize: 66, color: K.ink, padding: '16px 0', borderBottom: '4px dashed #D1D5DB', opacity: q, transform: `translateX(${interpolate(q, [0, 1], [-40, 0])}px)` }}><span>{r.t}</span><span>{r.v}</span></div>); })}
          {f >= tt && <div style={{ marginTop: 26, textAlign: 'center', fontFamily: MF, fontWeight: 900, color: K.co, transform: `scale(${interpolate(p, [0, 1], [0.6, 1])})` }}><div style={{ fontSize: 48, letterSpacing: 8, color: K.ink }}>TOPLAM</div><div style={{ fontSize: 112, lineHeight: '124px', whiteSpace: 'nowrap' }}>{s.total}</div></div>}
        </div>
      </div>
      {rows.slice(1).map((r, j) => <Sfx key={j} at={r.a} src="tick.wav" v={0.45} />)}<Sfx at={t0} src="tick.wav" v={0.4} />
      <Sfx at={tt} src="ding.wav" v={0.55} /><Sfx at={tt + 6} src="hit.mp3" v={0.45} />
    </AbsoluteFill>
  );
};

const CalPage = ({ d, m, c }) => (
  <div style={{ position: 'absolute', inset: 0, background: '#FFF8EC', border: `9px solid ${K.ink}`, borderRadius: 40, overflow: 'hidden' }}>
    <div style={{ height: 150, background: c, borderBottom: `9px solid ${K.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MF, fontWeight: 900, fontSize: 78, color: K.wh, letterSpacing: 3, ...stroke(10) }}>{m}</div>
    <div style={{ textAlign: 'center', fontFamily: MF, fontWeight: 900, fontSize: 290, lineHeight: '380px', color: K.ink }}>{d}</div>
  </div>
);
const Calendar = ({ s, t0, wt, i }) => {
  const f = useCurrentFrame();
  const k = enter(f, t0 - 5);
  const tf = s.to ? wt(s.flipAt, 22) : 1e9;
  const ang = interpolate(f, [tf, tf + 12], [0, -180], { ...clamp, easing: ease });
  const tr = s.ringAt ? wt(s.ringAt, 12) : -1;
  return (
    <AbsoluteFill>
      <Grid hue={i} />
      <Label txt={s.label} at={t0 - 3} y={240} />
      <div style={{ position: 'absolute', left: W / 2 - 270, top: 440, width: 540, height: 560, perspective: 1800, opacity: Math.min(1, k * 2), transform: `translateY(${interpolate(k, [0, 1], [240, 0]) + 7 * Math.sin(f / 17)}px) rotate(${interpolate(k, [0, 1], [-12, -3])}deg) scale(${interpolate(k, [0, 1], [0.6, 1])})`, filter: `drop-shadow(0 18px 0 ${K.ink})` }}>
        {s.to && <CalPage {...s.to} c={colOf(s.to.c)} />}
        {ang > -90 && <div style={{ position: 'absolute', inset: 0, transformOrigin: '50% 0%', transform: `rotateX(${ang}deg)` }}><CalPage {...s.from} c={s.from.c ? colOf(s.from.c) : '#3B82F6'} /></div>}
        {[150, 360].map((x) => <div key={x} style={{ position: 'absolute', left: x, top: -34, width: 30, height: 70, borderRadius: 15, background: '#C9CCD8', border: `7px solid ${K.ink}` }} />)}
        {tr >= 0 && <svg width="540" height="560" viewBox="0 0 540 560" style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}><Draw d="M270 210c150-8 205 75 190 165-16 95-120 140-215 130-100-10-170-80-160-160 10-80 90-140 205-130" at={tr} len={1200} col={K.co} w={20} dur={14} /></svg>}
      </div>
      <Sfx at={t0} src="pop.wav" v={0.45} />
      {s.to && <><Sfx at={tf - 5} src="whoosh.mp3" v={0.35} /><Sfx at={tf + 11} src="ding.wav" v={0.55} /></>}
      {tr >= 0 && <Sfx at={tr} src="pop.wav" v={0.5} />}
    </AbsoluteFill>
  );
};

const Stamp = ({ s, t0, wt, i }) => {
  const f = useCurrentFrame();
  const ts = wt(s.at, 16), col = colOf(s.col);
  const sx = shake(f, ts, 24) * Math.sin(f * 2.9), sy = shake(f, ts, 16) * Math.cos(f * 3.3);
  const passport = s.art === 'passport';
  const yi = passport ? 820 : 800;
  return (
    <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px)` }}>
      <Grid hue={i} />
      <Label txt={s.label} at={t0 - 3} y={240} bg={K.wh} />
      {passport ? <PassportArt at={t0 - 5} y={790} col={s.pcol} tilt={-3} /> : <VisaPage at={t0 - 5} />}
      <Imprint ts={ts} txt={s.stamp} col={col} y={yi} />
      <StampTool ts={ts} x={W / 2} y={yi - 60} />
      <AbsoluteFill style={{ background: col, opacity: interpolate(f, [ts, ts + 6], [0.22, 0], clamp) }} />
      <Sfx at={t0} src="pop.wav" v={0.4} /><Sfx at={ts - 7} src="whoosh.mp3" v={0.3} /><Sfx at={ts} src="hit.mp3" v={0.85} />
    </AbsoluteFill>
  );
};

const List = ({ s, t0, wt, i }) => {
  const f = useCurrentFrame();
  const n = s.rows.length, gap = n >= 5 ? 150 : n > 3 ? 170 : 190; const top = Math.max(400, Math.round(820 - ((n - 1) * gap + 150) / 2));
  const rows = s.rows.map((r, j) => ({ ...r, m: wt(r.at, 8 + j * 14) }));
  return (
    <AbsoluteFill>
      <Grid hue={i} />
      <Label txt={s.label} at={t0 - 3} y={240} />
      {rows.map((r, j) => {
        const a = Math.max(t0 - 4 + j * 2, r.m - 7); const k = sp(f, a, { damping: 13, mass: 0.7 });
        const on = f >= r.m; const y = top + j * gap;
        return (
          <React.Fragment key={j}>
            <div style={{ position: 'absolute', left: 70, top: y, width: 940, height: 150, borderRadius: 32, background: on ? (r.ok === false ? '#FFE4E1' : '#FFFFFF') : 'rgba(255,255,255,.85)', border: `7px solid ${K.ink}`, boxShadow: `0 10px 0 ${K.ink}`, display: 'flex', alignItems: 'center', boxSizing: 'border-box', lineHeight: 1.05, paddingLeft: 40, fontFamily: MF, fontWeight: 900, fontSize: r.t.length > 22 ? 54 : Math.min(76, Math.floor(730 / (r.t.length * 0.8))), whiteSpace: r.t.length > 22 ? "normal" : "nowrap", paddingRight: 150, color: K.ink, opacity: Math.min(1, k * 2), transform: `translateX(${interpolate(k, [0, 1], [j % 2 ? 300 : -300, 0])}px) scale(${on ? 1 + 0.05 * Math.max(0, 1 - (f - r.m) / 6) : 1})` }}>{r.t}</div>
            <Mark ok={r.ok !== false} at={r.m} x={930} y={y + 75} r={70} />
            <Sfx at={r.m} src={r.ok === false ? 'hit.mp3' : 'pop.wav'} v={r.ok === false ? 0.45 : 0.55} />
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

const Finger = ({ at }) => (
  <g transform="translate(210 230)">
    {[30, 58, 86, 114, 142].map((r, j) => <Draw key={j} d={`M${-r} ${r * 0.5}C${-r} ${-r * 1.5} ${r} ${-r * 1.5} ${r} ${r * 0.5}${j % 2 ? `M${r} ${r * 0.5}v${20 + j * 6}` : ''}`} at={at + j * 2} len={r * 6} col={K.gr} w={13} dur={10} />)}
    <Draw d="M0 -10v120" at={at + 4} len={130} col={K.gr} w={13} dur={8} />
  </g>
);
const Face = ({ at }) => (
  <g transform="translate(210 230)">
    <Draw d="M0 -150c90 0 120 70 120 140s-50 150-120 150-120-80-120-150 30-140 120-140z" at={at} len={900} col={K.gr} w={13} dur={14} />
    <Draw d="M-50 -20h30M20 -20h30M0 0v40M-40 80c25 20 55 20 80 0" at={at + 8} len={400} col={K.gr} w={12} dur={10} />
  </g>
);
const Scan = ({ s, t0, wt, i }) => {
  const f = useCurrentFrame();
  const a1 = wt(s.at, 10), a2 = Math.max(a1 + 10, wt(s.at2, 30));
  const box = (x, a, child) => {
    const k = sp(f, Math.min(a - 6, t0 + (x > W / 2 ? 2 : -3)), { damping: 13, mass: 0.7 });
    const ly = interpolate((f - a) % 30, [0, 30], [30, 430]);
    return (
      <div style={{ position: 'absolute', left: x - 215, top: 470, width: 430, height: 470, borderRadius: 34, background: 'rgba(7,9,24,.6)', border: `7px solid ${f >= a ? K.gr : 'rgba(255,255,255,.35)'}`, boxShadow: f >= a ? `0 0 50px rgba(34,197,94,.35)` : 'none', overflow: 'hidden', opacity: Math.min(1, k * 2), transform: `scale(${interpolate(k, [0, 1], [0.6, 1])})` }}>
        <svg width="430" height="470" viewBox="0 0 420 460">{f >= a && child}</svg>
        {f >= a && f < a + 60 && <div style={{ position: 'absolute', left: 0, right: 0, top: ly, height: 8, background: K.gr, boxShadow: `0 0 30px 10px rgba(34,197,94,.55)` }} />}
      </div>
    );
  };
  return (
    <AbsoluteFill>
      <Grid hue={i} />
      <Label txt={s.label} at={t0 - 3} y={240} />
      {box(W / 2 - 235, a1, <Finger at={a1} />)}
      {box(W / 2 + 235, a2, <Face at={a2} />)}
      <Sfx at={a1} src="tick.wav" v={0.5} /><Sfx at={a1 + 12} src="ding.wav" v={0.4} /><Sfx at={a2} src="tick.wav" v={0.5} /><Sfx at={a2 + 14} src="ding.wav" v={0.45} />
    </AbsoluteFill>
  );
};

const Big = ({ s, t0, wt, i }) => {
  const f = useCurrentFrame();
  const ta = wt(s.at, 10), tsb = s.subAt ? wt(s.subAt, 4) : ta + 12;
  const k = sp(f, ta, { damping: 8, mass: 0.6 }); const kr = enter(f, t0 - 5);
  return (
    <AbsoluteFill>
      <Grid hue={i} />
      <Label txt={s.label} at={t0 - 3} y={240} />
      <svg width="760" height="760" viewBox="0 0 760 760" style={{ position: 'absolute', left: W / 2 - 380, top: 380, opacity: kr, transform: `rotate(${f * 1.5}deg) scale(${interpolate(kr, [0, 1], [0.5, 1])})` }}>
        <circle cx="380" cy="380" r="330" fill="none" stroke="rgba(255,214,10,.5)" strokeWidth="18" strokeDasharray="40 30" />
        <circle cx="380" cy="380" r="280" fill="rgba(7,9,24,.55)" stroke="rgba(255,255,255,.15)" strokeWidth="6" />
      </svg>
      {f >= ta && <div style={{ position: 'absolute', top: 630, width: W, textAlign: 'center', fontFamily: MF, fontWeight: 900, fontSize: s.bs || Math.min(230, Math.round(1500 / s.big.length)), lineHeight: 1, color: K.wh, ...stroke(22), textShadow: '0 16px 0 rgba(0,0,0,.45)', transform: `scale(${interpolate(k, [0, 1], [2.2, 1])})`, opacity: Math.min(1, k * 2) }}>{s.big}</div>}
      {s.sub && <Label txt={s.sub} at={tsb} y={1060} bg={K.yl} size={60} rot={2} />}
      <Sfx at={ta} src="hit.mp3" v={0.7} />{s.sub && <Sfx at={tsb} src="pop.wav" v={0.5} />}
    </AbsoluteFill>
  );
};

// ---------- geçiş sarmalayıcı ----------
// geçiş türü (v10b): whip, sarı panel silme (slab), zoom-through, iris halkası; sırayla döner
const KINDS = ['wx', 'slab', 'zoom', 'iris'];
const kind = (k) => KINDS[(k - 1) % 4];
const Wrap = ({ A, b0, b1, last, first, children }) => {
  const f = useCurrentFrame() + A; // mutlak kare
  let tx = 0, ty = 0, sc = 1, bl = 0, op = 1, z = 1, br = 1, clip;
  const go = (u, sign, kd) => { // u 0..1 pencere ilerlemesi; sign -1 giden, +1 gelen
    u = Math.min(1, Math.max(0, u));
    const q = ease(u), v = Math.sin(Math.PI * u);
    if (kd === 'zoom') {
      if (sign < 0) { sc = 1 + 0.7 * q; op = 1 - interpolate(u, [0.35, 0.75], [0, 1], clamp); z = 3; bl = 26 * v; }
      else { sc = 0.82 + 0.18 * q; bl = 14 * (1 - q); }
    } else if (kd === 'slab') {
      if (sign < 0) { if (u >= 0.5) op = 0; tx = -90 * q; }
      else { if (u < 0.5) op = 0; else sc = 1.06 - 0.06 * ease((u - 0.5) * 2); }
    } else if (kd === 'iris') {
      if (sign < 0) { sc = 1 + 0.12 * q; br = 1 - 0.55 * q; }
      else { z = 3; clip = `circle(${(1180 * q).toFixed(1)}px at 50% 46%)`; sc = 1.12 - 0.12 * q; }
    } else {
      const d = (sign < 0 ? -q : 1 - q) * W * 1.02;
      tx = d; bl = 46 * v; sc = 1 + 0.06 * v;
    }
  };
  if (!first && f < b0 + TW / 2) go((f - (b0 - TW / 2)) / TW, 1, kind(b0.k));
  if (!last && f >= b1 - TW / 2) go((f - (b1 - TW / 2)) / TW, -1, kind(b1.k));
  const flt = [bl > 0.5 ? `blur(${bl.toFixed(1)}px)` : '', br < 0.99 ? `brightness(${br.toFixed(2)})` : ''].join(' ').trim();
  return (
    <AbsoluteFill style={{ zIndex: z, opacity: op, transform: `translate(${tx}px, ${ty}px) scale(${sc})`, filter: flt || undefined, clipPath: clip }}>{children}</AbsoluteFill>
  );
};
// geçiş üst katmanları (mutlak kare)
const TransFx = ({ bounds }) => {
  const f = useCurrentFrame();
  return bounds.map((b, i) => {
    const kd = kind(b.k), d = f - b;
    if (d < -8 || d > 8) return null;
    if (kd === 'slab') {
      const u = (f - (b - 7)) / 14; if (u <= 0 || u >= 1) return null;
      const x1 = interpolate(ease(u), [0, 1], [1.9 * W, -1.9 * W]);
      return (
        <AbsoluteFill key={i} style={{ zIndex: 9, overflow: 'hidden' }}>
          <div style={{ position: 'absolute', left: x1 - 0.5 * W - 200, top: -400, width: 260, height: H + 800, background: K.co, transform: 'skewX(-16deg)', borderLeft: `12px solid ${K.ink}` }} />
          <div style={{ position: 'absolute', left: x1 - 0.5 * W, top: -400, width: 2 * W, height: H + 800, background: K.yl, transform: 'skewX(-16deg)', borderLeft: `14px solid ${K.ink}`, borderRight: `14px solid ${K.ink}`, backgroundImage: 'repeating-linear-gradient(90deg, rgba(0,0,0,.06) 0 40px, transparent 40px 80px)' }} />
        </AbsoluteFill>
      );
    }
    if (kd === 'iris') {
      const u = (f - (b - TW / 2)) / TW; if (u <= 0 || u >= 1) return null;
      const r = 1180 * ease(u);
      return (
        <AbsoluteFill key={i} style={{ zIndex: 9 }}>
          <svg width={W} height={H} style={{ position: 'absolute' }}><circle cx={W / 2} cy={H * 0.46} r={r} fill="none" stroke={K.ink} strokeWidth="34" /><circle cx={W / 2} cy={H * 0.46} r={r} fill="none" stroke={K.yl} strokeWidth="20" /></svg>
        </AbsoluteFill>
      );
    }
    if (kd === 'zoom') return <AbsoluteFill key={i} style={{ zIndex: 9, background: '#fff', opacity: interpolate(d, [-2, 0, 5], [0, 0.3, 0], clamp) }} />;
    return null;
  });
};

// ---------- altyazı ----------
const cchunks = (ws) => {
  const out = []; let cur = [];
  ws.forEach((w, i) => {
    cur.push(w);
    const len = cur.map((x) => x.w).join(' ').length;
    if (cur.length >= 3 || len > 16 || /[.,:!?]$/.test(w.w) || i === ws.length - 1) { out.push(cur); cur = []; }
  });
  return out;
};
const Captions = ({ ws, total }) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const ch = React.useMemo(() => cchunks(ws), [ws]);
  const idx = ch.findIndex((c, i) => t >= c[0].s - 0.05 && t < (ch[i + 1] ? ch[i + 1][0].s - 0.05 : c[c.length - 1].e + 0.8));
  if (idx < 0) return null;
  const c = ch[idx];
  return (
    <div style={{ position: 'absolute', top: 1235, left: 40, right: 40, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 26px' }}>
      {c.map((w, i) => {
        const a = Math.round((w.s - 0.04) * FPS); if (f < a) return null;
        const k = sp(f, a, { damping: 10, mass: 0.45 });
        const on = t >= w.s - 0.04 && t < (c[i + 1] ? c[i + 1].s - 0.04 : w.e + 0.25);
        return <span key={i} style={{ fontFamily: MF, fontWeight: 900, fontSize: 104, lineHeight: 1.12, color: on ? K.yl : K.wh, ...stroke(18), textShadow: '0 9px 0 rgba(0,0,0,.6)', transform: `scale(${interpolate(k, [0, 1], [0.55, 1]) * (on ? 1.06 : 1)}) translateY(${interpolate(k, [0, 1], [24, 0])}px)`, display: 'inline-block' }}>{up(w.w.replace(/[.,:;]+$/, ''))}</span>;
      })}
    </div>
  );
};

const Progress = ({ sc, total }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: 'absolute', top: 64, left: 60, right: 60, display: 'flex', gap: 10 }}>
      {sc.map(([a, b], i) => <div key={i} style={{ flex: 1, height: 10, borderRadius: 5, background: 'rgba(255,255,255,.25)', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${interpolate(f, [a, b], [0, 100], clamp)}%`, background: f >= b ? K.wh : K.yl }} />
      </div>)}
    </div>
  );
};

export const Pulse = ({ n, al, aud }) => {
  const { durationInFrames: total } = useVideoConfig();
  const spec = specs.reels.find((r) => r.n === n);
  const ws = React.useMemo(() => words(al), [al]);
  if (!al) return null;
  const S = spec.scenes;
  const sc = timing(al, S.length, total);
  const bounds = sc.map(([a], i) => Object.assign(new Number(a), { k: i })); // b.k = geçiş sırası
  const sceneWords = (i) => { const [r0, r1] = al.ranges[i]; const a = al.start[r0] - 0.02, b = al.end[r1 - 1] + 0.02; return ws.filter((w) => w.s >= a && w.s <= b); };
  return (
    <AbsoluteFill style={{ background: K.bg, fontFamily: MF }}>
      <Grid />
      {S.map((s, i) => {
        const first = i === 0, last = i === S.length - 1;
        const A = first ? 0 : sc[i][0] - TW / 2, Z = last ? total : sc[i][1] + TW / 2;
        const t0 = sc[i][0] - A, dur = Z - A, sw = sceneWords(i);
        const hit = (re) => { const w = s.at && sw.find((x) => norm(x.w).startsWith(norm(s.at))); return w ? Math.max(t0 + 4, Math.round(w.s * FPS) - A) : t0 + 8; };
        const dot = sw.findIndex((w, j) => j < sw.length - 1 && /\.$/.test(w.w));
        const fw = s.fixAt && sw.find((x) => norm(x.w).startsWith(norm(s.fixAt)));
        const tf = fw ? Math.round(fw.s * FPS) - A : dot >= 0 ? Math.round(sw[dot + 1].s * FPS) - A : (sw.length ? Math.round(sw[sw.length - 1].e * FPS) - A + 2 : t0 + Math.round((sc[i][1] - sc[i][0]) * 0.55));
        const wt = (word, d) => { if (!word) return t0 + d; const [w0, nth] = word.split('@'); const m = sw.filter((x) => norm(x.w).startsWith(norm(w0)))[(+nth || 1) - 1]; return m ? Math.max(t0 - 2, Math.round(m.s * FPS) - A) : t0 + d; };
        const props = { s, t0, dur, sw, i, n: { A }, A, ta: hit(), tf, wt };
        const body = { hook: <Hook {...props} />, price: <Price {...props} />, total: <Total {...props} />, mistake: <Mistake {...props} />, cta: <Cta {...props} />, compare: <Compare {...props} />, receipt: <Receipt {...props} />, calendar: <Calendar {...props} />, stamp: <Stamp {...props} />, list: <List {...props} />, scan: <Scan {...props} />, big: <Big {...props} /> }[s.type];
        const ch = s.chip && wt(s.chip.at, 12);
        return (
          <Sequence key={i} from={A} durationInFrames={Z - A}>
            <Wrap A={A} b0={bounds[i]} b1={bounds[i + 1]} first={first} last={last}>{body}{s.chip && <><Label txt={s.chip.t} at={ch} y={s.chip.y || 1060} size={s.chip.size || 66} bg={s.chip.bg || K.yl} rot={3} /><Sfx at={ch} src="pop.wav" v={0.55} /></>}</Wrap>
          </Sequence>
        );
      })}
      <TransFx bounds={bounds.slice(1)} />
      {bounds.slice(1).map((b, i) => <Sfx key={i} at={b - 6} src="whoosh.mp3" v={kind(b.k) === 'zoom' ? 0.38 : 0.5} />)}
      <AbsoluteFill style={{ zIndex: 10 }}>
        <AbsoluteFill style={{ background: 'radial-gradient(130% 90% at 50% 45%, transparent 60%, rgba(0,0,0,.45) 100%)' }} />
        <Progress sc={sc} total={total} />
        <Captions ws={ws} total={total} />
      </AbsoluteFill>
      <Audio src={staticFile(`audio/${aud || n}.mp3`)} />
      <Audio src={staticFile('sfx/bed.mp3')} loop volume={(f) => interpolate(f, [0, 10, total - 40, total - 30, total - 5, total], [0, 0.085, 0.085, 0.16, 0.16, 0], clamp)} />
    </AbsoluteFill>
  );
};
