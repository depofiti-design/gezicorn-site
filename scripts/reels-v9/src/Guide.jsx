// "Gitmeden önce bilmen gereken N şey" rehber reeli (20 Aralık 2026). specs.json: layout "guide", sahneler ghook / item / gcta.
import React from 'react';
import { AbsoluteFill, Sequence, Audio, Img, staticFile, useCurrentFrame, useVideoConfig, interpolate, spring, Easing } from 'remotion';
import specs from '../specs.json';
import { FPS, C, F, up, clamp, useFont, timing, words, chunks } from './Reel';

const P = { bg: '#F4EEE3', ink: '#14202B', or: '#F26B1D', mute: '#6B7280', card: '#FFFFFF' };
const sp = (f, d = 0, c = { damping: 12, mass: 0.7 }) => spring({ frame: f - d, fps: FPS, config: c });

// ---------- ikonlar (200x200, düz çizim) ----------
const S = { stroke: P.ink, strokeWidth: 8, strokeLinejoin: 'round', strokeLinecap: 'round' };
const ICONS = {
  plane: (t) => (<g>
    <path d="M100 18c10 0 14 10 14 22v38l66 36v18l-66-18v34l18 14v14l-32-8-32 8v-14l18-14v-34l-66 18v-18l66-36V40c0-12 4-22 14-22z" fill={t} {...S} />
  </g>),
  bag: (t) => (<g>
    <rect x="72" y="18" width="56" height="30" rx="10" fill="none" {...S} />
    <rect x="40" y="46" width="120" height="124" rx="16" fill={t} {...S} />
    <path d="M76 46v124M124 46v124" stroke={P.ink} strokeWidth="7" /><circle cx="64" cy="180" r="10" fill={P.ink} /><circle cx="136" cy="180" r="10" fill={P.ink} />
  </g>),
  battery: (t) => (<g>
    <rect x="56" y="30" width="88" height="150" rx="14" fill="#fff" {...S} /><rect x="82" y="16" width="36" height="16" rx="4" fill={P.ink} />
    <path d="M108 58l-30 54h26l-10 46 34-62h-26z" fill="#FACC15" {...S} strokeWidth="6" />
    <circle cx="150" cy="150" r="30" fill="#EF4444" {...S} /><path d="M138 138l24 24M162 138l-24 24" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
  </g>),
  drop: (t) => (<g>
    <path d="M100 20C74 64 52 92 52 122a48 48 0 0096 0c0-30-22-58-48-102z" fill={t} {...S} />
    <rect x="70" y="112" width="60" height="30" rx="8" fill="#fff" stroke={P.ink} strokeWidth="5" />
    <text x="100" y="134" textAnchor="middle" fontSize="20" fontWeight="800" fill={P.ink}>100ml</text>
  </g>),
  bed: (t) => (<g>
    <rect x="28" y="104" width="144" height="42" rx="8" fill={t} {...S} />
    <rect x="42" y="78" width="46" height="28" rx="10" fill="#fff" {...S} />
    <path d="M28 56v116M172 146v26" fill="none" {...S} />
  </g>),
  doc: (t) => (<g>
    <path d="M52 22h70l32 32v124H52z" fill="#fff" {...S} />
    <path d="M122 22v32h32" fill="none" {...S} />
    <path d="M72 92h60M72 118h60M72 144h40" fill="none" {...S} />
    <circle cx="146" cy="160" r="22" fill={t} {...S} />
  </g>),
  ticket: (t) => (<g>
    <path d="M24 56h152v30a14 14 0 000 28v30H24v-30a14 14 0 000-28z" fill={t} {...S} />
    <path d="M128 60v80" stroke="#fff" strokeWidth="6" strokeDasharray="10 8" />
    <rect x="44" y="80" width="64" height="10" rx="5" fill="#fff" /><rect x="44" y="104" width="44" height="10" rx="5" fill="#fff" />
  </g>),
  visa: (t) => (<g>
    <rect x="38" y="22" width="104" height="146" rx="12" fill={t} {...S} />
    <circle cx="90" cy="80" r="26" fill="none" stroke="#fff" strokeWidth="7" />
    <path d="M64 80h52M90 54c-12 16-12 36 0 52M90 54c12 16 12 36 0 52" stroke="#fff" strokeWidth="5" fill="none" />
    <rect x="62" y="124" width="56" height="10" rx="5" fill="#fff" />
    <circle cx="148" cy="150" r="30" fill="#22C55E" {...S} /><path d="M134 150l10 10 20-22" stroke="#fff" strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </g>),
  qr: (t) => (<g>
    <rect x="52" y="14" width="96" height="172" rx="18" fill="#fff" {...S} />
    <rect x="70" y="46" width="60" height="60" rx="6" fill="#fff" stroke={P.ink} strokeWidth="5" />
    {[[74, 50], [108, 50], [74, 84]].map(([x, y], i) => <rect key={i} x={x} y={y} width="18" height="18" fill={P.ink} />)}
    {[[100, 80], [112, 92], [100, 96], [116, 76]].map(([x, y], i) => <rect key={i} x={x} y={y} width="8" height="8" fill={P.ink} />)}
    <rect x="70" y="124" width="60" height="22" rx="11" fill={t} /><rect x="86" y="164" width="28" height="6" rx="3" fill={P.ink} />
  </g>),
  warn: () => (<g>
    <path d="M100 20L184 172H16Z" fill="#FACC15" {...S} />
    <path d="M100 74v46" stroke={P.ink} strokeWidth="16" strokeLinecap="round" /><circle cx="100" cy="146" r="10" fill={P.ink} />
  </g>),
  cash: () => (<g>
    <g transform="rotate(-10 100 100)"><rect x="22" y="58" width="150" height="80" rx="10" fill="#4ADE80" {...S} /><circle cx="97" cy="98" r="20" fill="none" stroke={P.ink} strokeWidth="6" /></g>
    <g transform="rotate(6 100 100)"><rect x="34" y="82" width="150" height="80" rx="10" fill="#22C55E" {...S} /><text x="109" y="138" fontSize="48" fontWeight="800" textAnchor="middle" fill={P.ink} fontFamily={F}>$</text></g>
  </g>),
  taxi: (t) => (<g>
    <path d="M30 128V92c0-8 6-14 14-14h70l34 26h16c8 0 14 6 14 14v10z" fill={t} {...S} />
    <path d="M54 78l12-30h40l20 30" fill="#BFDBFE" {...S} />
    <circle cx="60" cy="140" r="20" fill={P.ink} /><circle cx="60" cy="140" r="7" fill="#fff" />
    <circle cx="146" cy="140" r="20" fill={P.ink} /><circle cx="146" cy="140" r="7" fill="#fff" />
    <rect x="70" y="20" width="44" height="20" rx="6" fill="#FACC15" {...S} />
  </g>),
  sim: (t) => (<g>
    <path d="M50 30h70l30 30v110a10 10 0 0 1-10 10H50a10 10 0 0 1-10-10V40a10 10 0 0 1 10-10z" fill={t} {...S} />
    <rect x="62" y="92" width="76" height="62" rx="8" fill="#FACC15" {...S} /><path d="M100 92v62M62 123h76" stroke={P.ink} strokeWidth="5" />
    <path d="M150 20c14 10 22 24 22 40M146 36c7 6 10 14 10 22" stroke={P.or} strokeWidth="8" fill="none" strokeLinecap="round" />
  </g>),
  print: (t) => (<g>
    <rect x="58" y="20" width="84" height="60" fill="#fff" {...S} />
    <rect x="24" y="72" width="152" height="70" rx="14" fill={t} {...S} /><circle cx="152" cy="96" r="7" fill="#FACC15" />
    <rect x="52" y="118" width="96" height="66" fill="#fff" {...S} />
    <rect x="66" y="134" width="30" height="30" fill={P.ink} /><rect x="104" y="138" width="32" height="7" rx="3" fill={P.ink} /><rect x="104" y="154" width="24" height="7" rx="3" fill={P.ink} />
  </g>),
  clock: (t) => (<g>
    <circle cx="100" cy="104" r="76" fill="#fff" {...S} /><circle cx="100" cy="104" r="62" fill="none" stroke={t} strokeWidth="10" strokeDasharray="195 400" transform="rotate(-90 100 104)" />
    <path d="M100 104V62M100 104l30 18" stroke={P.ink} strokeWidth="10" strokeLinecap="round" /><circle cx="100" cy="104" r="8" fill={P.ink} />
  </g>),
  card: (t) => (<g>
    <rect x="18" y="52" width="164" height="104" rx="14" fill={t} {...S} /><rect x="18" y="76" width="164" height="20" fill={P.ink} />
    <rect x="34" y="112" width="40" height="26" rx="5" fill="#FACC15" /><rect x="92" y="122" width="70" height="8" rx="4" fill="#fff" />
    <circle cx="158" cy="44" r="26" fill="#EF4444" {...S} /><path d="M146 32l24 24M170 32l-24 24" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
  </g>),
  food: (t) => (<g>
    <path d="M24 98h152c0 44-34 74-76 74s-76-30-76-74z" fill={t} {...S} />
    <path d="M70 78c-8-14 8-22 0-38M100 78c-8-14 8-22 0-38M130 78c-8-14 8-22 0-38" stroke={P.or} strokeWidth="7" fill="none" strokeLinecap="round" />
    <path d="M142 30l-34 64M162 38l-40 58" stroke={P.ink} strokeWidth="7" strokeLinecap="round" />
  </g>),
  pin: (t) => (<g>
    <path d="M100 184s-58-62-58-104a58 58 0 0 1 116 0c0 42-58 104-58 104z" fill={t} {...S} /><circle cx="100" cy="80" r="22" fill="#fff" {...S} />
  </g>),
  chat: (t) => (<g>
    <path d="M22 40h104a12 12 0 0 1 12 12v56a12 12 0 0 1-12 12H62l-26 22v-22H22a12 12 0 0 1-12-12V52a12 12 0 0 1 12-12z" fill={t} {...S} />
    <path d="M84 132h78l24 20v-20h2a10 10 0 0 0 10-10V82a10 10 0 0 0-10-10h-46" fill="#fff" {...S} />
    {[44, 70, 96].map((x) => <circle key={x} cx={x} cy="80" r="7" fill="#fff" />)}
  </g>),
};

// ---------- parçalar ----------
// Higgsfield 3D ikonlar (public/img/hf/ikon). Reelin tüm maddeleri kapsanıyorsa kullanılır, karışık stil olmasın.
const HF = { bag: 'i01', plane: 'i02', bed: 'i03', card: 'i04', sim: 'i05', cash: 'i06', clock: 'i07', warn: 'i08', pin: 'i10', shield: 'i11', calendar: 'i12', doc: 'doc', print: 'print', chat: 'chat', food: 'food', drop: 'drop', ticket: 'ticket', visa: 'visa', qr: 'qr', taxi: 'taxi', battery: 'battery' };
const Leak = ({ src }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 6, 16], [0, 0.9, 0], clamp);
  return <Img src={staticFile(`img/hf/gecis/${src}.jpg`)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', mixBlendMode: 'screen', opacity: o, transform: `translateX(${interpolate(f, [0, 16], [-260, 260])}px) scale(1.3)` }} />;
};

const Bg = ({ theme }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: P.bg, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: -300 + Math.sin(f / 70) * 80, top: 380 + Math.cos(f / 60) * 60, width: 900, height: 900, borderRadius: 450, background: theme, opacity: 0.07, filter: 'blur(40px)' }} />
      <div style={{ position: 'absolute', right: -260 + Math.cos(f / 80) * 70, top: 1100, width: 700, height: 700, borderRadius: 350, background: P.or, opacity: 0.08, filter: 'blur(40px)' }} />
      <AbsoluteFill style={{ backgroundImage: `linear-gradient(rgba(20,32,43,.05) 2px, transparent 2px), linear-gradient(90deg, rgba(20,32,43,.05) 2px, transparent 2px)`, backgroundSize: '60px 60px', backgroundPosition: `0 ${(f * 0.5) % 60}px` }} />
    </AbsoluteFill>
  );
};

const Progress = ({ k, n, f0 }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: 'absolute', top: 175, left: 70, right: 70, height: 64, background: P.ink, borderRadius: 32, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 18px', boxShadow: '0 10px 24px rgba(20,32,43,.25)' }}>
      {Array.from({ length: n }, (_, i) => {
        const done = i < k - 1, cur = i === k - 1;
        const p = cur ? sp(f - f0, 4, { damping: 9 }) : 1;
        const sz = cur ? 44 + 10 * p : 34;
        return (
          <React.Fragment key={i}>
            {i > 0 && <div style={{ flex: 1, height: 6, margin: '0 6px', borderRadius: 3, background: i < k ? P.or : 'rgba(255,255,255,.18)' }} />}
            <div style={{ width: sz, height: sz, borderRadius: sz, background: done || cur ? P.or : 'rgba(255,255,255,.18)', border: cur ? '4px solid #fff' : 'none', color: '#fff', fontWeight: 800, fontSize: cur ? 28 : 20, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{i + 1}</div>
          </React.Fragment>
        );
      })}
    </div>
  );
};

const Hook = ({ s, r, items }) => {
  const f = useCurrentFrame();
  const a = sp(f, 0), b = sp(f, 6), c = sp(f, 12, { damping: 8 });
  const wave = Math.sin(f / 6) * 3;
  return (
    <AbsoluteFill style={{ alignItems: 'center', fontFamily: F }}>
      {s.photo ? <div style={{ position: 'absolute', top: 170, left: 60, right: 60, height: 400, borderRadius: 36, overflow: 'hidden', border: `6px solid ${P.ink}`, boxShadow: `14px 14px 0 ${P.ink}`, transform: `scale(${0.85 + 0.15 * a})`, opacity: a }}>
        <Img src={staticFile(`img/hf/kanca/${s.photo}.jpg`)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.05 + f * 0.0016})` }} />
      </div> :
      <div style={{ position: 'absolute', top: 260, transform: `scale(${a}) rotate(${-4 + wave * 0.4}deg)` }}>
        {s.flag ? <Img src={staticFile(`img/flags/${s.flag}.png`)} style={{ width: 360, borderRadius: 18, border: `8px solid ${P.ink}`, boxShadow: `14px 14px 0 ${P.ink}`, transform: `skewY(${wave * 0.6}deg)` }} /> : <svg width="330" height="330" viewBox="0 0 200 200">{(ICONS[s.icon] || ICONS.pin)(r.theme || C.teal)}</svg>}
      </div>}
      <div style={{ position: 'absolute', top: 600, left: 60, right: 60, background: P.ink, borderRadius: 40, padding: '56px 40px 60px', textAlign: 'center', transform: `translateY(${(1 - b) * 120}px)`, opacity: b, boxShadow: '0 30px 60px rgba(20,32,43,.35)' }}>
        <div style={{ color: '#fff', fontWeight: 800, fontSize: s.country.length > 10 ? 104 : 120, lineHeight: 1 }}>{s.country}</div>
        <div style={{ color: '#fff', opacity: 0.85, fontWeight: 700, fontSize: 46, marginTop: 22, lineHeight: 1.15 }}>{s.top}</div>
        <div style={{ color: P.or, fontWeight: 800, fontSize: 190, lineHeight: 1, marginTop: 14, transform: `scale(${c})` }}>{s.count || items} {s.unit || 'ŞEY'}</div>
      </div>
    </AbsoluteFill>
  );
};

const Item = ({ s, k, theme, hf }) => {
  const f = useCurrentFrame();
  const pill = sp(f, 2, { damping: 10 }), ic = sp(f, 6, { damping: 9, mass: 0.8 }), lt = sp(f, 12), num = sp(f, 10, { damping: 7 });
  const bob = Math.sin(f / 14) * 10;
  const Icon = ICONS[s.icon] || ICONS.pin;
  return (
    <AbsoluteFill style={{ alignItems: 'center', fontFamily: F }}>
      <div style={{ position: 'absolute', top: 300, transform: `scale(${pill})`, background: theme, color: '#fff', fontWeight: 800, fontSize: 50, padding: '14px 40px', borderRadius: 50, border: `5px solid ${P.ink}`, boxShadow: `6px 6px 0 ${P.ink}`, letterSpacing: 1 }}>{s.pill}</div>
      <div style={{ position: 'absolute', top: 440, width: 600, height: 560, background: P.card, borderRadius: 48, border: `6px solid ${P.ink}`, boxShadow: `16px 16px 0 ${P.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${ic}) rotate(${(1 - ic) * -10}deg)` }}>
        {hf ? <Img src={staticFile(`img/hf/ikon/${HF[s.icon]}.png`)} style={{ width: 400, height: 400, objectFit: 'contain', transform: `translateY(${bob}px) rotate(${Math.sin(f / 20) * 3}deg)`, filter: 'drop-shadow(0 18px 22px rgba(20,32,43,.25))' }} />
          : <svg width="420" height="420" viewBox="0 0 200 200" style={{ transform: `translateY(${bob}px) rotate(${Math.sin(f / 20) * 3}deg)` }}>{Icon(theme)}</svg>}
        <div style={{ position: 'absolute', top: -44, left: -44, width: 120, height: 120, borderRadius: 60, background: P.or, border: `6px solid ${P.ink}`, color: '#fff', fontWeight: 800, fontSize: 70, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${num})` }}>{k}</div>
      </div>
      <div style={{ position: 'absolute', top: 1060, left: 60, right: 60, background: P.ink, borderRadius: 26, padding: '28px 36px 30px 50px', overflow: 'hidden', transform: `translateX(${(1 - lt) * -1100}px)` }}>
        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 16, background: P.or }} />
        <div style={{ color: '#fff', fontWeight: 800, fontSize: s.title.length > 22 ? 56 : 66, lineHeight: 1.05 }}>{up(s.title)}</div>
        <div style={{ color: '#fff', opacity: 0.8, fontWeight: 600, fontSize: 38, marginTop: 10 }}>{s.sub}</div>
      </div>
    </AbsoluteFill>
  );
};

const Cta = ({ s, theme }) => {
  const f = useCurrentFrame();
  const a = sp(f, 0, { damping: 8 }), b = sp(f, 10);
  return (
    <AbsoluteFill style={{ alignItems: 'center', fontFamily: F }}>
      <svg width="300" height="360" viewBox="0 0 100 120" style={{ position: 'absolute', top: 300, transform: `scale(${a}) rotate(${Math.sin(f / 10) * 4}deg)` }}>
        <path d="M14 6h72v108L50 88 14 114z" fill={P.or} stroke={P.ink} strokeWidth="5" strokeLinejoin="round" />
      </svg>
      <div style={{ position: 'absolute', top: 720, fontWeight: 800, fontSize: 170, color: P.ink, transform: `scale(${a})` }}>{s.big}</div>
      <div style={{ position: 'absolute', top: 930, left: 80, right: 80, textAlign: 'center', fontWeight: 700, fontSize: 52, color: P.ink, opacity: b }}>{s.small}</div>
      <div style={{ position: 'absolute', top: 1080, transform: `scale(${b})`, background: theme, color: '#fff', fontWeight: 800, fontSize: 56, padding: '16px 46px', borderRadius: 50, border: `5px solid ${P.ink}`, boxShadow: `6px 6px 0 ${P.ink}` }}>gezicorn.com</div>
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
  const p = spring({ frame: Math.round((t - c[0].s) * FPS), fps: FPS, config: { damping: 14 } });
  return (
    <div style={{ position: 'absolute', left: 60, right: 60, top: 1330, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '4px 28px', fontFamily: F, transform: `scale(${0.88 + 0.12 * p})` }}>
      {c.map((w, k) => {
        const on = t >= w.s - 0.03, cur = on && t < w.e + 0.05;
        return <span key={k} style={{ fontWeight: 800, fontSize: 62, color: cur ? P.or : on ? P.ink : 'rgba(20,32,43,.35)', transform: cur ? 'scale(1.04)' : 'none', whiteSpace: 'nowrap' }}>{w.w}</span>;
      })}
    </div>
  );
};

const Out = ({ dur, children }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [dur - 6, dur], [1, 0], clamp);
  return <AbsoluteFill style={{ opacity: o, transform: `scale(${interpolate(f, [dur - 6, dur], [1, 0.96], { ...clamp, easing: Easing.in(Easing.cubic) })})` }}>{children}</AbsoluteFill>;
};

export const Guide = ({ n, al, aud }) => {
  useFont();
  const { durationInFrames: total } = useVideoConfig();
  const r = specs.reels.find((x) => x.n === n);
  if (!al || !r) return <AbsoluteFill style={{ background: P.bg }} />;
  const tm = timing(al, r.scenes.length, total);
  const theme = r.theme || C.teal;
  const nItems = r.scenes.filter((s) => s.type === 'item').length;
  const hf = r.scenes.every((s) => s.type !== 'item' || HF[s.icon]);
  let k = 0;
  return (
    <AbsoluteFill style={{ fontFamily: F }}>
      <Bg theme={theme} />
      <Audio src={staticFile('sfx/bed.mp3')} volume={0.06} loop />
      <Audio src={staticFile(`audio/${aud || n}.mp3`)} volume={1} />
      {r.scenes.map((s, i) => {
        const [a, b] = tm[i];
        const dur = b - a;
        const idx = s.type === 'item' ? ++k : 0;
        return (
          <React.Fragment key={i}>
            <Sequence from={a} durationInFrames={dur}>
              <Out dur={dur}>
                {s.type === 'ghook' && <Hook s={s} r={r} items={nItems} />}
                {s.type === 'item' && <Item s={s} k={idx} theme={theme} hf={hf} />}
                {s.type === 'gcta' && <Cta s={s} theme={theme} />}
              </Out>
            </Sequence>
            {s.type === 'item' && <Sequence from={a} durationInFrames={dur}><Progress k={idx} n={nItems} f0={0} /></Sequence>}
            {i > 0 && r.leak !== false && <Sequence from={a - 7} durationInFrames={16}><Leak src={i % 2 ? 'g11' : 'g14'} /></Sequence>}
            {i > 0 && <Sequence from={a - 3} durationInFrames={20}><Audio src={staticFile('sfx/whoosh.mp3')} volume={0.25} /></Sequence>}
            {s.type === 'item' && <Sequence from={a + 8} durationInFrames={20}><Audio src={staticFile('sfx/pop.wav')} volume={0.3} /></Sequence>}
          </React.Fragment>
        );
      })}
      <Sequence from={0} durationInFrames={20}><Audio src={staticFile('sfx/hit.mp3')} volume={0.35} /></Sequence>
      <Captions al={al} total={total} />
      <div style={{ position: 'absolute', top: 92, left: 70, display: 'flex', alignItems: 'center', gap: 12, fontFamily: F }}>
        <Img src={staticFile('img/globe.webp')} style={{ width: 52 }} />
        <span style={{ fontWeight: 800, fontSize: 36, color: P.ink }}>gezicorn</span>
      </div>
    </AbsoluteFill>
  );
};
