// 图景配图：为每条背记卡生成有冲击力的原创 SVG 画面（19 种意象场景 + 可配色 + 大字水印 + 画面文案）
import { useId } from 'react';

export const ART_SCENES = [
  'moon-river', 'great-river', 'frontier', 'mountain', 'pavilion', 'rain-bamboo', 'plum-snow', 'autumn-window',
  'boat-night', 'sword-wine', 'lantern', 'crane-cloud', 'spring-garden', 'starry-sea', 'scroll', 'battle', 'pastoral', 'palace', 'snow-river',
  'school', 'courtyard', 'brook',
] as const;

interface Props {
  scene?: string;
  palette?: string[];
  caption?: string;
  glyph?: string;          // 画面水印大字（如诗句首字/词头），可选
  className?: string;
  rounded?: boolean;
  showCaption?: boolean;
  compact?: boolean;       // 列表小卡：省去部分细节
}

const DEF_PAL = ['#0d1326', '#e0a12e', '#ffd166'];

function clampHex(hex: string, fallback: string) {
  return /^#[0-9a-fA-F]{6}$/.test(String(hex || '')) ? hex : fallback;
}

/** 由种子生成确定的伪随机序列（避免每次渲染变化） */
function seeded(seed: number) {
  let s = seed % 2147483647; if (s <= 0) s += 2147483646;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

function splitCaption(text: string, max = 22): string[] {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  if (!s) return [];
  if (s.length <= max) return [s];
  return [s.slice(0, max), s.slice(max, max * 2 - 1) + (s.length > max * 2 - 1 ? '…' : '')];
}

export default function ReciteArt({ scene = 'moon-river', palette, caption = '', glyph = '', className = '', rounded = true, showCaption = true, compact = false }: Props) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '');
  const bg = clampHex(palette?.[0] || '', DEF_PAL[0]);
  const a = clampHex(palette?.[1] || '', DEF_PAL[1]);
  const l = clampHex(palette?.[2] || '', DEF_PAL[2]);

  const R = seeded(String(scene).length * 97 + 13);
  const stars = (n: number, maxY = 220, color = l) => Array.from({ length: n }, (_, i) => {
    const x = Math.round(R() * 640); const y = Math.round(R() * maxY); const r = 0.7 + R() * 1.6;
    return <circle key={`st${i}`} cx={x} cy={y} r={r.toFixed(1)} fill={color} opacity={(0.25 + R() * 0.6).toFixed(2)} />;
  });
  const mt = (pts: string, fill: string, op = 1, key = 'm') => <polygon key={key} points={pts} fill={fill} opacity={op} />;
  const water = (y: number, fill: string, op = 0.5) => (
    <g>
      <rect x="0" y={y} width="640" height={400 - y} fill={fill} opacity={op} />
      {Array.from({ length: 7 }, (_, i) => (
        <line key={i} x1={40 + i * 34} y1={y + 16 + i * 14} x2={170 + (i % 3) * 60} y2={y + 16 + i * 14} stroke={l} strokeWidth="1.4" opacity="0.16" />
      ))}
    </g>
  );
  const birds = (x: number, y: number, n: number, color = '#0b1020', s = 1) => Array.from({ length: n }, (_, i) => (
    <path key={i} d={`M${x + i * 34 * s} ${y + (i % 2) * 14 * s} q${8 * s} ${-8 * s} ${16 * s} 0 q${8 * s} ${-8 * s} ${16 * s} 0`} fill="none" stroke={color} strokeWidth={1.8 * s} strokeLinecap="round" opacity="0.8" />
  ));
  const petals = (n: number, color: string, seed = 3) => { const r = seeded(seed); return Array.from({ length: n }, (_, i) => {
    const x = Math.round(r() * 640); const y = Math.round(r() * 380); const rot = Math.round(r() * 180);
    return <ellipse key={i} cx={x} cy={y} rx={4 + r() * 3} ry={2 + r() * 1.5} fill={color} opacity={0.5 + r() * 0.4} transform={`rotate(${rot} ${x} ${y})`} />;
  }); };
  const rain = (n: number, color = l, len = 46) => { const r = seeded(77 + n); return Array.from({ length: n }, (_, i) => {
    const x = Math.round(r() * 720) - 40; const y = Math.round(r() * 320);
    return <line key={i} x1={x} y1={y} x2={x - len * 0.42} y2={y + len} stroke={color} strokeWidth="1.2" opacity={0.18 + r() * 0.3} />;
  }).slice(0, compact ? Math.min(n, 10) : n); };
  const snow = (n: number, color = '#ffffff') => { const r = seeded(31 + n); return Array.from({ length: n }, (_, i) => (
    <circle key={i} cx={Math.round(r() * 640)} cy={Math.round(r() * 400)} r={(1 + r() * 2).toFixed(1)} fill={color} opacity={(0.35 + r() * 0.55).toFixed(2)} />
  )); };

  let art: React.ReactNode = null;
  switch (scene) {
    case 'moon-river':
      art = (
        <g>
          {stars(30, 200)}
          <circle cx="470" cy="128" r="118" fill={`url(#${uid}-glow)`} />
          <circle cx="470" cy="128" r="66" fill={l} opacity="0.96" />
          <circle cx="470" cy="128" r="84" fill="none" stroke={l} strokeWidth="1.4" opacity="0.35" />
          {mt('0,250 110,190 210,236 320,178 420,232 540,196 640,238 640,300 0,300', '#050b18', 0.82, 'm1')}
          {water(262, '#06101f', 0.66)}
          <g opacity="0.55">{Array.from({ length: 9 }, (_, i) => <line key={i} x1={420 - i * 14} y1={282 + i * 11} x2={532 + i * 10} y2={282 + i * 11} stroke={l} strokeWidth={2.4 - i * 0.16} strokeLinecap="round" opacity={0.7 - i * 0.06} />)}</g>
          <g transform="translate(210 286)">
            <path d="M0 26 Q74 44 168 26 L146 40 Q80 52 22 40 Z" fill="#04070f" />
            <path d="M72 26 L72 -36 L116 22 Z" fill={a} opacity="0.85" />
            <line x1="72" y1="-36" x2="72" y2="26" stroke="#04070f" strokeWidth="3" />
            <circle cx="30" cy="18" r="4" fill={l} opacity="0.95" />
          </g>
          <path d="M80 330 q40 -12 80 0 M480 352 q46 -14 92 0 M300 372 q40 -12 80 0" stroke={l} strokeWidth="1.4" fill="none" opacity="0.22" />
        </g>
      );
      break;
    case 'great-river':
      art = (
        <g>
          <circle cx="520" cy="96" r="110" fill={`url(#${uid}-glow)`} />
          <circle cx="520" cy="96" r="46" fill={l} opacity="0.9" />
          {mt('0,140 90,60 180,150 250,100 310,170 310,400 0,400', '#040912', 0.94, 'cl1')}
          {mt('640,150 560,70 480,160 430,120 380,190 380,400 640,400', '#040912', 0.94, 'cl2')}
          <path d="M0 300 Q120 230 240 300 T480 296 T720 288 L720 400 L0 400 Z" fill={a} opacity="0.34" />
          <path d="M0 334 Q140 260 280 334 T560 330 T840 320 L840 400 L0 400 Z" fill="#04101c" opacity="0.86" />
          <path d="M0 372 Q160 316 320 372 T640 366 T960 360 L960 400 L0 400 Z" fill={a} opacity="0.42" />
          {!compact && Array.from({ length: 12 }, (_, i) => <circle key={i} cx={110 + i * 42} cy={250 + (i % 4) * 26} r={2 + (i % 3)} fill="#fff" opacity="0.4" />)}
          <g transform="translate(280 322)">
            <path d="M0 12 Q40 22 84 12 L72 20 Q40 26 10 20 Z" fill="#03070e" />
            <line x1="40" y1="14" x2="40" y2="-16" stroke="#03070e" strokeWidth="2.4" />
            <path d="M40 -16 L62 2 L40 4 Z" fill={l} opacity="0.9" />
          </g>
          <path d="M512 200 q10 -12 20 0 M556 230 q8 -10 16 0" stroke="#040912" strokeWidth="2.4" fill="none" opacity="0.85" />
        </g>
      );
      break;
    case 'frontier':
      art = (
        <g>
          <circle cx="498" cy="150" r="128" fill={`url(#${uid}-glow)`} />
          <circle cx="498" cy="150" r="52" fill={l} opacity="0.95" />
          <path d="M0 300 Q140 258 280 288 T640 270 L640 400 L0 400 Z" fill="#1b1208" opacity="0.9" />
          <path d="M0 336 Q180 296 360 326 T720 312 L720 400 L0 400 Z" fill="#0f0a06" opacity="0.94" />
          <line x1="250" y1="292" x2="250" y2="166" stroke={l} strokeWidth="5" opacity="0.9" strokeLinecap="round" />
          <path d="M250 170 q-14 -22 -2 -36 q16 10 8 34 Z" fill={l} opacity="0.5" />
          <g transform="translate(360 306)">
            <path d="M0 22 Q30 10 62 22 L56 30 Q30 24 6 30 Z" fill="#070503" />
            <path d="M26 20 Q22 -2 30 -16 L36 -16 Q46 -2 40 20 Z" fill="#070503" />
            <circle cx="33" cy="-20" r="5" fill="#070503" />
            <path d="M52 20 L86 -18" stroke="#070503" strokeWidth="2.6" />
            <path d="M86 -18 L96 -6" stroke={l} strokeWidth="2" opacity="0.85" />
          </g>
          {!compact && <g opacity="0.9">{Array.from({ length: 5 }, (_, i) => <line key={i} x1={92 + i * 22} y1={318 - (i % 2) * 8} x2={86 + i * 22} y2={260 - (i % 2) * 8} stroke="#070503" strokeWidth="2.4" />)}</g>}
          {birds(120, 110, 3, '#1b1208', 0.9)}
        </g>
      );
      break;
    case 'mountain':
      art = (
        <g>
          {stars(18, 160)}
          <circle cx="120" cy="90" r="86" fill={`url(#${uid}-glow)`} />
          {mt('0,400 0,250 90,180 170,240 260,120 360,230 440,140 540,220 640,160 640,400', '#0a1822', 0.96, 'p1')}
          {mt('190,400 260,120 300,170 360,230 420,170 470,400', '#050d16', 0.95, 'p2')}
          <polygon points="260,120 238,170 258,160 272,182 290,158 300,170" fill={l} opacity="0.88" />
          <polygon points="440,140 424,172 440,164 452,180 462,158" fill={l} opacity="0.6" />
          <path d="M0 300 Q120 270 240 296 T480 290 T720 300 L720 400 L0 400 Z" fill="#081420" opacity="0.7" />
          <path d="M300 400 L300 330 L330 326 L330 302 L356 298 L356 274 L382 270 L382 246" stroke={l} strokeWidth="2.4" fill="none" opacity="0.4" strokeDasharray="2 10" strokeLinecap="round" />
          <g transform="translate(470 84)" opacity="0.85">
            <path d="M0 0 q12 -10 24 0 q12 -10 24 0 M20 18 q10 -8 20 0 q10 -8 20 0" stroke="#050d16" strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>
        </g>
      );
      break;
    case 'pavilion':
      art = (
        <g>
          <circle cx="150" cy="120" r="120" fill={`url(#${uid}-glow)`} />
          <circle cx="150" cy="120" r="50" fill={l} opacity="0.9" />
          <path d="M0 220 Q160 180 320 214 T640 200 L640 256 L0 256 Z" fill={a} opacity="0.28" />
          {mt('0,400 0,290 120,240 250,300 360,260 460,320 560,276 640,300 640,400', '#07121f', 0.92, 'h1')}
          {mt('330,400 330,262 420,230 520,262 520,400', '#050c16', 1, 'h2')}
          <g transform="translate(360 196)">
            <path d="M-52 26 Q0 -16 52 26 L34 26 L28 20 L-28 20 L-34 26 Z" fill="#050c16" />
            <path d="M-34 26 L-34 84 L-22 84 L-22 26 Z M22 26 L22 84 L34 84 L34 26 Z" fill="#050c16" />
            <path d="M-40 62 L40 62" stroke={a} strokeWidth="3" opacity="0.8" />
            <circle cx="0" cy="42" r="7" fill={l} opacity="0.95" />
          </g>
          {water(340, '#06101c', 0.75)}
          <path d="M60 364 q50 -12 100 0 M420 372 q56 -12 112 0" stroke={l} strokeWidth="1.4" fill="none" opacity="0.24" />
          {birds(420, 100, 3, '#07121f', 1)}
        </g>
      );
      break;
    case 'rain-bamboo':
      art = (
        <g>
          {Array.from({ length: 80 }, (_, i) => { const x = 20 + i * 8; return <line key={i} x1={x} y1={-20} x2={x - 70} y2={430} stroke={l} strokeWidth="1" opacity={0.1 + (i % 5) * 0.05} />; })}
          {Array.from({ length: 6 }, (_, i) => {
            const x = 70 + i * 102; const w = 9 + (i % 2) * 3;
            return (
              <g key={i}>
                <line x1={x} y1={-10} x2={x + 10} y2={410} stroke={a} strokeWidth={w} opacity="0.72" />
                {Array.from({ length: 7 }, (_, j) => <line key={j} x1={x - 4} y1={40 + j * 52} x2={x + 14} y2={40 + j * 52} stroke="#07110d" strokeWidth="2.4" opacity="0.8" />)}
                {Array.from({ length: 4 }, (_, j) => <path key={j} d={`M${x + 8} ${60 + j * 88} q${34 + (j % 2) * 16} ${-14} ${58 + (j % 3) * 10} ${-2} q${-26} ${14} ${-58} ${2} Z`} fill={a} opacity="0.62" />)}
              </g>
            );
          })}
          <g transform="translate(430 210)">
            <path d="M-30 -6 L32 -6 L16 -22 L-14 -22 Z" fill={l} opacity="0.92" />
            <circle cx="2" cy="-2" r="12" fill="#050b08" />
            <path d="M-16 6 Q2 -4 22 6 L32 86 L-28 86 Z" fill="#050b08" />
            <path d="M-30 88 Q0 96 34 88" stroke={l} strokeWidth="1.6" fill="none" opacity="0.4" />
          </g>
          <path d="M0 392 Q120 372 240 392 T480 388 T720 392 L720 400 L0 400 Z" fill="#040a07" opacity="0.9" />
        </g>
      );
      break;
    case 'plum-snow':
      art = (
        <g>
          {stars(20, 170, '#ffffff')}
          <circle cx="480" cy="144" r="120" fill={`url(#${uid}-glow)`} />
          <circle cx="480" cy="144" r="58" fill="#fff6e0" opacity="0.92" />
          <path d="M-10 330 Q120 280 210 200 Q280 140 380 120 Q330 170 300 210 Q236 256 180 290 Q300 262 372 286 Q300 300 236 322 Q150 350 80 372 Z" fill="#1b0b10" />
          <path d="M380 120 Q420 86 470 92 M210 200 Q190 150 220 128 M300 210 Q350 190 392 200" stroke="#1b0b10" strokeWidth="9" fill="none" strokeLinecap="round" />
          {[[240, 176], [296, 132], [352, 108], [410, 90], [466, 96], [206, 226], [176, 268], [336, 250], [386, 230], [120, 292], [70, 340], [250, 300]].map(([x, y], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r={8 - (i % 3)} fill={a} opacity="0.95" />
              <circle cx={x - 4} cy={y - 3} r={2.4} fill={l} opacity="0.95" />
              <circle cx={x + 12} cy={y + 8} r={4.4} fill={a} opacity="0.75" />
            </g>
          ))}
          {snow(compact ? 18 : 44)}
          <path d="M0 380 Q160 360 320 378 T640 374 L640 400 L0 400 Z" fill="#0d0a12" />
        </g>
      );
      break;
    case 'autumn-window':
      art = (
        <g>
          <rect x="0" y="0" width="640" height="400" fill="#0a0c14" opacity="0.35" />
          <circle cx="300" cy="250" r="150" fill={`url(#${uid}-glow)`} />
          <rect x="96" y="36" width="448" height="300" rx="8" fill="#060910" stroke={a} strokeWidth="5" opacity="0.92" />
          <line x1="248" y1="36" x2="248" y2="336" stroke={a} strokeWidth="4" />
          <line x1="392" y1="36" x2="392" y2="336" stroke={a} strokeWidth="4" />
          <line x1="96" y1="136" x2="544" y2="136" stroke={a} strokeWidth="4" />
          <line x1="96" y1="236" x2="544" y2="236" stroke={a} strokeWidth="4" />
          {rain(compact ? 10 : 30, l, 40)}
          {petals(compact ? 5 : 12, a, 9)}
          <g transform="translate(300 208)">
            <ellipse cx="0" cy="0" rx="62" ry="40" fill={l} opacity="0.22" />
            <rect x="-12" y="-4" width="24" height="30" rx="4" fill={l} opacity="0.95" />
            <path d="M-16 6 Q0 -12 16 6 Z" fill={a} opacity="0.9" />
            <path d="M-42 74 Q0 54 42 74 L30 96 L-30 96 Z" fill="#05070d" />
            <circle cx="0" cy="52" r="13" fill="#05070d" />
          </g>
          <rect x="0" y="336" width="640" height="64" fill="#05070d" />
          <path d="M180 366 Q320 350 460 366" stroke={a} strokeWidth="3" fill="none" opacity="0.35" />
        </g>
      );
      break;
    case 'boat-night':
      art = (
        <g>
          {stars(26, 190)}
          <path d="M440 86 A52 52 0 1 1 392 158 A44 44 0 1 0 440 86 Z" fill={l} opacity="0.95" />
          <circle cx="440" cy="120" r="96" fill={`url(#${uid}-glow)`} />
          {mt('0,238 150,204 300,232 430,206 560,228 640,212 640,260 0,260', '#050b18', 0.86, 'bn1')}
          {water(250, '#050f1c', 0.8)}
          <g transform="translate(250 286)">
            <path d="M0 26 Q88 48 196 26 L170 44 Q92 56 26 44 Z" fill="#03060d" />
            <path d="M84 26 L84 -48 L134 22 Z" fill={a} opacity="0.8" />
            <path d="M58 22 L58 -18 L86 20 Z" fill={a} opacity="0.5" />
            <line x1="160" y1="14" x2="160" y2="-22" stroke="#03060d" strokeWidth="2.6" />
            <circle cx="160" cy="-24" r="7" fill={l} opacity="0.95" />
            <circle cx="160" cy="-24" r="18" fill={l} opacity="0.2" />
          </g>
          {!compact && <g opacity="0.85">{Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${30 + i * 22} 396 q6 -44 12 -58 M${30 + i * 22} 338 q-10 -8 -16 -6 M${30 + i * 22} 338 q10 -12 18 -10`} stroke="#0a1420" strokeWidth="3" fill="none" strokeLinecap="round" />)}</g>}
          <path d="M300 318 q40 -10 80 0 M420 352 q46 -12 92 0" stroke={l} strokeWidth="1.4" fill="none" opacity="0.22" />
        </g>
      );
      break;
    case 'sword-wine':
      art = (
        <g>
          <circle cx="320" cy="150" r="170" fill={`url(#${uid}-glow)`} />
          <rect x="0" y="300" width="640" height="100" fill="#120c08" />
          <path d="M0 300 L640 300" stroke={a} strokeWidth="3" opacity="0.5" />
          <g transform="translate(320 120) rotate(16)">
            <rect x="-10" y="-150" width="20" height="250" rx="3" fill="#e8e3d5" opacity="0.94" />
            <path d="M-10 -150 L0 -186 L10 -150 Z" fill={l} />
            <rect x="-10" y="-150" width="7" height="250" fill="#fff" opacity="0.35" />
            <rect x="-38" y="98" width="76" height="13" rx="4" fill={a} />
            <rect x="-13" y="111" width="26" height="56" rx="6" fill="#2b1a12" stroke={a} strokeWidth="2" />
          </g>
          <g transform="translate(150 286)">
            <path d="M-44 0 Q44 -6 48 -40 L30 -52 Q20 -18 -40 -16 Z" fill={a} opacity="0.9" />
            <path d="M-30 -52 L30 -52 L22 -30 L-22 -30 Z" fill={l} opacity="0.85" />
            <rect x="-26" y="-52" width="52" height="12" rx="4" fill="#2b1a12" />
            <ellipse cx="0" cy="2" rx="44" ry="8" fill="#1a0f0a" opacity="0.6" />
          </g>
          <g transform="translate(520 306)">
            <path d="M0 0 L0 -150 L42 -132 L0 -110 Z" fill={a} opacity="0.9" />
            <line x1="0" y1="0" x2="0" y2="-160" stroke="#1a0f0a" strokeWidth="4" />
          </g>
          {!compact && Array.from({ length: 10 }, (_, i) => <circle key={i} cx={110 + i * 46} cy={60 + (i % 3) * 30} r={1.6} fill={l} opacity="0.5" />)}
        </g>
      );
      break;
    case 'lantern':
      art = (
        <g>
          {stars(20, 130)}
          <circle cx="120" cy="80" r="80" fill={`url(#${uid}-glow)`} />
          <path d="M0 250 L640 250 L640 400 L0 400 Z" fill="#0a0a12" />
          {mt('0,250 60,196 130,250 200,210 270,250 350,200 430,250 500,214 570,250 640,216 640,250', '#05060c', 0.95, 'roof')}
          {[0, 1, 2].map((row) => Array.from({ length: 5 }, (_, i) => {
            const x = 70 + i * 126 + row * 28; const y = 54 + row * 62;
            return (
              <g key={`${row}-${i}`}>
                <line x1={x} y1={y - 26} x2={x} y2={y - 12} stroke="#05060c" strokeWidth="2" />
                <ellipse cx={x} cy={y} rx="16" ry="19" fill={a} />
                <ellipse cx={x} cy={y} rx="16" ry="19" fill={`url(#${uid}-glow)`} opacity="0.8" />
                <rect x={x - 7} y={y - 21} width="14" height="4" rx="2" fill={l} />
                <rect x={x - 7} y={y + 17} width="14" height="4" rx="2" fill={l} />
              </g>
            );
          }))}
          {!compact && <g opacity="0.92">{[[90, 320, 22], [170, 336, 18], [260, 316, 24], [360, 338, 19], [450, 318, 23], [540, 336, 20]].map(([x, y, s], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <circle cx="0" cy={-s * 2.1} r={s * 0.44} fill="#03040a" />
              <path d={`M${-s * 0.7} ${-s * 1.5} Q0 ${-s * 2} ${s * 0.7} ${-s * 1.5} L${s * 0.8} ${s * 0.9} L${-s * 0.8} ${s * 0.9} Z`} fill="#03040a" />
            </g>
          ))}</g>}
          <path d="M250 80 l4 26 M250 80 l-14 20 M250 80 l16 18 M360 60 l4 26 M360 60 l-14 20 M360 60 l16 18" stroke={l} strokeWidth="1.6" opacity="0.6" />
        </g>
      );
      break;
    case 'crane-cloud':
      art = (
        <g>
          <circle cx="500" cy="110" r="120" fill={`url(#${uid}-glow)`} />
          <circle cx="500" cy="110" r="46" fill={l} opacity="0.88" />
          <path d="M-20 250 Q100 200 230 240 T470 232 T700 244 L700 400 L-20 400 Z" fill={a} opacity="0.22" />
          <path d="M-20 300 Q120 252 260 292 T540 284 T700 296 L700 400 L-20 400 Z" fill="#081420" opacity="0.86" />
          <ellipse cx="150" cy="290" rx="120" ry="30" fill={l} opacity="0.14" />
          <ellipse cx="520" cy="330" rx="150" ry="34" fill={l} opacity="0.12" />
          <g transform="translate(268 120)">
            <path d="M0 0 Q60 -26 120 6 Q70 6 40 22 Q20 36 -8 44 Q6 26 0 0 Z" fill="#f8f4ec" opacity="0.96" />
            <path d="M120 6 L154 -6 L130 16 Z" fill={a} />
            <path d="M20 12 Q56 44 110 38 Q58 34 30 26 Z" fill="#f8f4ec" opacity="0.8" />
            <path d="M96 2 L150 -34 L118 10 Z" fill="#f8f4ec" opacity="0.9" />
            <circle cx="140" cy="0" r="3.2" fill="#0b1020" />
            <line x1="0" y1="4" x2="-40" y2="20" stroke="#f8f4ec" strokeWidth="3" opacity="0.8" />
          </g>
          <g transform="translate(120 320)" opacity="0.9">
            <path d="M-24 0 Q0 -30 24 0 L16 0 L16 40 L-16 40 L-16 0 Z" fill="#050d16" />
            <path d="M-40 0 Q0 -44 40 0 Z" fill="#050d16" />
            <line x1="0" y1="-30" x2="0" y2="-64" stroke="#050d16" strokeWidth="3" />
          </g>
        </g>
      );
      break;
    case 'spring-garden':
      art = (
        <g>
          <circle cx="500" cy="110" r="130" fill={`url(#${uid}-glow)`} />
          <circle cx="500" cy="110" r="54" fill={l} opacity="0.9" />
          <path d="M-10 396 Q120 330 280 350 T640 330 L640 400 L-10 400 Z" fill="#12241a" opacity="0.92" />
          <path d="M0 400 L0 250 Q80 236 150 268 L150 400 Z" fill="#e8e1d0" opacity="0.14" />
          <circle cx="250" cy="300" r="70" fill="#0a1510" opacity="0.9" />
          <circle cx="250" cy="300" r="60" fill="none" stroke={l} strokeWidth="4" opacity="0.55" />
          <path d="M250 380 L250 330 M250 350 Q210 330 196 296 M250 342 Q288 320 302 290" stroke="#12241a" strokeWidth="6" fill="none" strokeLinecap="round" />
          <g transform="translate(470 250)">
            <path d="M-70 150 Q-40 60 10 30 Q54 6 100 -30" stroke="#3a2118" strokeWidth="9" fill="none" strokeLinecap="round" />
            <path d="M10 30 Q0 -6 -24 -18 M54 8 Q76 20 104 16 M10 30 Q40 48 60 78" stroke="#3a2118" strokeWidth="5" fill="none" strokeLinecap="round" />
            {[[-24, -18], [0, -28], [26, 4], [44, 12], [104, 16], [60, 78], [10, 30], [-40, 60], [80, -24]].map(([x, y], i) => (
              <g key={i}>
                <circle cx={x} cy={y} r="9" fill={a} opacity="0.95" />
                <circle cx={x} cy={y} r="3.6" fill={l} />
              </g>
            ))}
          </g>
          {petals(compact ? 8 : 22, a, 21)}
          <g transform="translate(180 100)" opacity="0.9">
            <path d="M0 0 q20 -18 40 0 q10 12 26 6 q-18 10 -30 0 q-16 -16 -36 -6 Z" fill="#f8f4ec" opacity="0.9" />
          </g>
          {birds(360, 90, 2, '#12241a', 0.9)}
        </g>
      );
      break;
    case 'starry-sea':
      art = (
        <g>
          <circle cx="210" cy="90" r="170" fill={`url(#${uid}-glow)`} />
          {Array.from({ length: compact ? 40 : 90 }, (_, i) => { const r = seeded(i * 13 + 5); const x = Math.round(r() * 640); const y = Math.round(r() * 250); const rad = 0.6 + r() * 1.8; return <circle key={i} cx={x} cy={y} r={rad.toFixed(1)} fill={i % 9 === 0 ? a : l} opacity={(0.3 + r() * 0.7).toFixed(2)} />; })}
          <path d="M-20 120 Q160 40 340 96 T700 60 L700 120 Q480 160 280 130 T-20 170 Z" fill={l} opacity="0.1" />
          <path d="M520 60 L470 104 L512 96 L498 142 L560 84 L516 92 Z" fill={l} opacity="0.9" />
          <path d="M0 282 L640 282 L640 400 L0 400 Z" fill="#061220" opacity="0.94" />
          {Array.from({ length: 8 }, (_, i) => <line key={i} x1={80 + i * 62} y1={296 + (i % 3) * 20} x2={150 + i * 62} y2={296 + (i % 3) * 20} stroke={l} strokeWidth="1.6" opacity="0.3" />)}
          <path d="M0 400 L0 330 L90 300 L170 330 L170 400 Z M170 400 L170 340 L300 316 L420 348 L420 400 Z" fill="#03080f" />
          <polygon points="250,316 300,296 350,316" fill={a} opacity="0.3" />
          <path d="M300 316 L300 250" stroke="#03080f" strokeWidth="3" />
          <path d="M300 250 L340 262 L300 276 Z" fill={a} opacity="0.9" />
        </g>
      );
      break;
    case 'scroll':
      art = (
        <g>
          <circle cx="320" cy="130" r="170" fill={`url(#${uid}-glow)`} />
          <rect x="0" y="286" width="640" height="114" fill="#100d0a" />
          <path d="M100 290 L540 290 L520 400 L120 400 Z" fill="#e9dfc6" opacity="0.94" />
          <path d="M100 290 L540 290 L536 308 L104 308 Z" fill={a} opacity="0.35" />
          <path d="M120 400 L520 400 L524 386 L116 386 Z" fill={a} opacity="0.3" />
          {Array.from({ length: 6 }, (_, i) => <line key={i} x1={150 + i * 4} y1={322 + i * 11} x2={470 - i * 6} y2={322 + i * 11} stroke="#2b2118" strokeWidth="2.2" opacity="0.5" />)}
          <rect x="430" y="330" width="34" height="34" rx="4" fill={a} opacity="0.9" />
          <text x="447" y="354" textAnchor="middle" fontSize="20" fontFamily="serif" fontWeight="700" fill="#fff8ec">数</text>
          <g transform="translate(520 180) rotate(28)">
            <rect x="-8" y="-10" width="16" height="200" rx="6" fill="#2b1a12" />
            <path d="M-8 -10 Q0 -70 8 -10 Z" fill="#e8e1d0" />
            <path d="M-8 -12 Q0 -52 8 -12 Z" fill="#1a120c" />
          </g>
          <g transform="translate(120 250)">
            <rect x="-34" y="0" width="68" height="44" rx="6" fill={a} opacity="0.9" />
            <rect x="-26" y="-8" width="52" height="12" rx="4" fill={l} opacity="0.85" />
            <circle cx="0" cy="-24" r="16" fill={l} opacity="0.18" />
          </g>
          {!compact && petsInk()}
        </g>
      );
      break;
    case 'battle':
      art = (
        <g>
          <circle cx="320" cy="120" r="180" fill={`url(#${uid}-glow)`} />
          <path d="M0 120 Q90 60 180 112 Q250 150 320 96 Q400 148 480 100 Q560 70 640 118 L640 210 L0 210 Z" fill="#05070d" opacity="0.96" />
          <path d="M120 90 L132 150 M170 78 L182 138 M460 84 L472 144 M520 100 L532 160" stroke={l} strokeWidth="2.6" opacity="0.7" />
          <path d="M40 236 L600 236 L600 400 L40 400 Z" fill="#0a0c12" />
          {Array.from({ length: 9 }, (_, i) => <rect key={i} x={40 + i * 62} y={216} width="44" height="22" rx="3" fill="#0a0c12" />)}
          <path d="M40 236 L600 236" stroke={a} strokeWidth="3" opacity="0.6" />
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${170 + i * 150} 236)`}>
              <line x1="0" y1="0" x2="0" y2="-150" stroke="#05070d" strokeWidth="4" />
              <path d="M0 -150 Q46 -136 80 -146 L80 -112 Q44 -104 0 -116 Z" fill={a} opacity="0.92" />
            </g>
          ))}
          {!compact && <g opacity="0.9">{Array.from({ length: 8 }, (_, i) => { const x = 60 + i * 72; return <g key={i}><line x1={x} y1={400} x2={x + (i % 2 ? 16 : -10)} y2={292} stroke="#05070d" strokeWidth="3" /><path d={`M${x + (i % 2 ? 16 : -10)} 292 l-6 -18 l12 6 Z`} fill="#9aa4b2" opacity="0.8" /></g>; })}</g>}
          {Array.from({ length: 5 }, (_, i) => <path key={i} d={`M${90 + i * 110} 380 q30 -14 60 0 q-30 -4 -60 0 Z`} fill={l} opacity="0.16" />)}
        </g>
      );
      break;
    case 'pastoral':
      art = (
        <g>
          <circle cx="130" cy="100" r="130" fill={`url(#${uid}-glow)`} />
          <circle cx="130" cy="100" r="48" fill={l} opacity="0.92" />
          {mt('0,230 140,160 280,220 400,176 520,226 640,190 640,260 0,260', '#0b1a16', 0.9, 'fa1')}
          {mt('0,262 160,220 340,256 500,228 640,254 640,300 0,300', '#08130f', 0.94, 'fa2')}
          <path d="M0 300 Q160 270 320 300 T640 292 L640 400 L0 400 Z" fill="#0c1a12" />
          {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${-20 + i * 84} 340 Q${120 + i * 76} 300 ${260 + i * 80} 344`} stroke={a} strokeWidth="3" fill="none" opacity="0.4" />)}
          <g transform="translate(400 232)">
            <path d="M-40 34 L-40 6 L0 -18 L40 6 L40 34 Z" fill="#070c09" />
            <path d="M-52 8 L0 -26 L52 8" stroke="#070c09" strokeWidth="9" fill="none" strokeLinecap="round" />
            <rect x="-12" y="14" width="24" height="20" fill={l} opacity="0.55" />
            <path d="M0 -26 q-8 -22 6 -40 q14 18 4 40 Z" fill={l} opacity="0.18" />
            {!compact && <path d="M0 -66 q8 -12 0 -24 q-8 12 0 24 Z M14 -84 q8 -10 0 -20 q-8 10 0 20 Z" fill={l} opacity="0.16" />}
          </g>
          {!compact && <g>{Array.from({ length: 12 }, (_, i) => <circle key={i} cx={70 + i * 46} cy={370 - (i % 3) * 14} r="4.6" fill={a} opacity="0.85" />)}</g>}
          {birds(300, 90, 2, '#0b1a16', 0.9)}
        </g>
      );
      break;
    case 'palace':
      art = (
        <g>
          {stars(16, 140)}
          <circle cx="150" cy="110" r="110" fill={`url(#${uid}-glow)`} />
          <circle cx="150" cy="110" r="42" fill={l} opacity="0.9" />
          <path d="M0 250 Q160 214 320 240 T640 232 L640 400 L0 400 Z" fill="#100a0c" opacity="0.9" />
          {[0, 1, 2].map((row) => (
            <g key={row} transform={`translate(${320 - row * 4} ${226 - row * 56})`}>
              <path d={`M${-180 + row * 34} 0 L${-120 + row * 24} -40 L${-40 + row * 10} -40 L${-40 + row * 10} -58 L${40 - row * 10} -58 L${40 - row * 10} -40 L${120 - row * 24} -40 L${180 - row * 34} 0 Z`} fill="#05070b" />
              <path d={`M${-180 + row * 34} 0 L${-156 + row * 30} -10 L${156 - row * 30} -10 L${180 - row * 34} 0 Z`} fill={a} opacity="0.38" />
              <path d={`M-20 -40 L-20 -58 M0 -40 L0 -58 M20 -40 L20 -58`} stroke={l} strokeWidth="2" opacity="0.5" />
            </g>
          ))}
          <rect x="200" y="240" width="240" height="160" fill="#0a0709" />
          <rect x="284" y="270" width="72" height="130" rx="34" fill="#05070b" />
          <path d="M284 270 Q320 230 356 270" fill="none" stroke={a} strokeWidth="4" opacity="0.7" />
          {[0, 1].map((i) => <line key={i} x1={230 + i * 152} y1={250} x2={230 + i * 152} y2={400} stroke={a} strokeWidth="6" opacity="0.6" />)}
          <path d="M0 400 Q160 380 320 396 T640 392 L640 400 L0 400 Z" fill="#03050a" />
          {!compact && <g opacity="0.85">{Array.from({ length: 4 }, (_, i) => <g key={i} transform={`translate(${120 + i * 130} 392)`}><path d="M-10 0 Q-2 -50 0 -70 Q4 -50 10 0 Z" fill={l} opacity="0.35" /></g>)}</g>}
        </g>
      );
      break;
    case 'snow-river':
      art = (
        <g>
          <circle cx="320" cy="140" r="180" fill={`url(#${uid}-glow)`} />
          {mt('0,262 120,150 230,236 340,120 470,240 560,180 640,244 640,300 0,300', '#0e1c2c', 0.96, 'sn1')}
          <polygon points="340,120 312,178 336,168 350,190 368,164" fill="#ffffff" opacity="0.9" />
          <polygon points="120,150 100,192 120,184 132,200 142,180" fill="#ffffff" opacity="0.6" />
          <rect x="0" y="262" width="640" height="138" fill="#0a1624" />
          <path d="M0 302 Q160 286 320 302 T640 298 L640 314 Q480 340 320 318 T0 322 Z" fill="#1c3348" opacity="0.6" />
          <g transform="translate(268 300)">
            <path d="M0 16 Q52 28 112 16 L96 28 Q56 34 16 28 Z" fill="#050b12" />
            <path d="M52 16 Q44 -12 54 -32 Q64 -12 60 16 Z" fill="#050b12" />
            <circle cx="55" cy="-34" r="7" fill={l} opacity="0.95" />
            <line x1="96" y1="8" x2="130" y2="-30" stroke="#050b12" strokeWidth="2.6" />
            <line x1="130" y1="-30" x2="150" y2="40" stroke="#050b12" strokeWidth="1.4" opacity="0.7" />
          </g>
          {snow(compact ? 20 : 60)}
          <path d="M40 360 q40 -10 80 0 M480 368 q46 -12 92 0" stroke={l} strokeWidth="1.2" fill="none" opacity="0.2" />
        </g>
      );
      break;
    case 'school':
      art = (
        <g>
          <rect x="0" y="0" width="640" height="400" fill="#0d1a22" opacity="0.35" />
          <rect x="70" y="70" width="220" height="150" fill="#0a141c" opacity="0.9" />
          <line x1="180" y1="70" x2="180" y2="220" stroke={l} strokeWidth="3" opacity="0.5" />
          <line x1="70" y1="145" x2="290" y2="145" stroke={l} strokeWidth="3" opacity="0.5" />
          <rect x="70" y="70" width="220" height="150" fill={l} opacity="0.08" />
          <path d="M0 292 L640 292 L640 400 L0 400 Z" fill="#0a1218" />
          <g transform="translate(320 250)">
            <path d="M-120 42 L120 42 L104 62 L-104 62 Z" fill={a} opacity="0.85" />
            <rect x="-104" y="62" width="16" height="46" fill="#0a1218" />
            <rect x="88" y="62" width="16" height="46" fill="#0a1218" />
            <rect x="-52" y="6" width="104" height="32" fill="#e9e2d5" opacity="0.86" />
            <line x1="-40" y1="18" x2="40" y2="18" stroke="#26323a" strokeWidth="2" opacity="0.6" />
            <line x1="-40" y1="27" x2="20" y2="27" stroke="#26323a" strokeWidth="2" opacity="0.45" />
            <rect x="-10" y="-24" width="20" height="30" fill={l} opacity="0.9" />
            <path d="M-4 -24 L-4 -40 L6 -34" stroke={l} strokeWidth="2" fill="none" opacity="0.8" />
          </g>
          {birds(430, 120, 3, '#0a141c', 0.9)}
          <path d="M370 300 q30 -10 60 0 M470 330 q34 -12 68 0" stroke={l} strokeWidth="1.2" fill="none" opacity="0.18" />
        </g>
      );
      break;
    case 'courtyard':
      art = (
        <g>
          <rect x="0" y="0" width="640" height="400" fill="#141c18" opacity="0.4" />
          <path d="M0 236 L200 150 L440 150 L640 236 L640 400 L0 400 Z" fill="#101713" opacity="0.92" />
          <path d="M200 150 L320 92 L440 150 Z" fill={a} opacity="0.42" />
          <rect x="232" y="236" width="176" height="120" fill="#0b110d" />
          <rect x="252" y="262" width="60" height="54" fill={l} opacity="0.5" />
          <rect x="326" y="262" width="60" height="54" fill={l} opacity="0.28" />
          <rect x="0" y="356" width="640" height="44" fill="#0a0f0b" />
          <g transform="translate(96 300)">
            <rect x="0" y="0" width="86" height="56" fill={a} opacity="0.55" />
            <circle cx="43" cy="28" r="15" fill={l} opacity="0.9" />
          </g>
          <path d="M486 356 L486 250" stroke="#0b110d" strokeWidth="7" />
          <circle cx="486" cy="232" r="42" fill={a} opacity="0.35" />
          {petals(compact ? 6 : 14, l, 9)}
        </g>
      );
      break;
    case 'brook':
      art = (
        <g>
          {mt('0,190 90,120 200,186 300,128 420,196 540,140 640,200 640,300 0,300', '#0f1d1a', 0.9, 'bk1')}
          <path d="M0 300 Q160 260 320 300 T640 292 L640 400 L0 400 Z" fill={a} opacity="0.28" />
          <path d="M0 330 Q200 292 380 330 T700 322 L700 400 L0 400 Z" fill="#08161a" opacity="0.85" />
          <g opacity="0.5">{Array.from({ length: 8 }, (_, i) => <line key={i} x1={60 + i * 70} y1={340 + (i % 3) * 16} x2={130 + i * 70} y2={340 + (i % 3) * 16} stroke={l} strokeWidth="1.6" opacity="0.5" />)}</g>
          {!compact && Array.from({ length: 7 }, (_, i) => <ellipse key={i} cx={90 + i * 74} cy={286 + (i % 2) * 18} rx={16} ry={7} fill="#0b1712" opacity="0.9" />)}
          <path d="M470 300 L470 236 M470 236 q-26 -10 -34 -34 M470 236 q26 -12 36 -32" stroke="#0b1712" strokeWidth="4" fill="none" opacity="0.85" />
          {birds(120, 120, 2, '#0b1712', 0.9)}
        </g>
      );
      break;
    default:
      art = null;
  }

  const capLines = showCaption ? splitCaption(caption) : [];
  const capW = Math.min(560, Math.max(170, ...capLines.map((s) => s.length * 24 + 44)));
  const capH = capLines.length > 1 ? 68 : 44;
  const g = String(glyph || '').trim().slice(0, 1);

  return (
    <div className={`recite-art ${rounded ? 'rounded' : ''} ${className}`}>
      <svg viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice" role="img" aria-label={caption || scene}>
        <defs>
          <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0%" stopColor={bg} />
            <stop offset="100%" stopColor="#02040a" />
          </linearGradient>
          <radialGradient id={`${uid}-glow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={l} stopOpacity="0.55" />
            <stop offset="45%" stopColor={a} stopOpacity="0.22" />
            <stop offset="100%" stopColor={a} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${uid}-vig`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#000" stopOpacity="0.05" />
            <stop offset="72%" stopColor="#000" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#000" stopOpacity="0.62" />
          </linearGradient>
        </defs>
        <rect width="640" height="400" fill={`url(#${uid}-bg)`} />
        {g && (
          <text x="612" y="248" textAnchor="end" fontSize="260" fontFamily="'STKaiti','KaiTi','Songti SC','Noto Serif SC',serif" fontWeight="800" fill={l} opacity="0.1">{g}</text>
        )}
        {art}
        <rect width="640" height="400" fill={`url(#${uid}-vig)`} />
        {capLines.length > 0 && (
          <g>
            <rect x="20" y={400 - 22 - capH} width={capW} height={capH} rx="10" fill="#05070d" opacity="0.62" />
            <rect x="20" y={400 - 22 - capH} width="5" height={capH} rx="2.5" fill={a} />
            {capLines.map((line, i) => (
              <text key={i} x="38" y={400 - 22 - capH + 28 + i * 26} fontSize="18.5" fontFamily="'Noto Serif SC','Songti SC','STZhongsong','SimSun',serif" fontWeight="700" fill="#fff8ec" opacity="0.96">{line}</text>
            ))}
          </g>
        )}
      </svg>
    </div>
  );
}

function petsInk() {
  return (
    <g opacity="0.5">
      <ellipse cx="586" cy="208" rx="26" ry="12" fill="#2b2118" transform="rotate(-28 586 208)" />
      <ellipse cx="604" cy="236" rx="14" ry="7" fill="#2b2118" transform="rotate(-20 604 236)" />
      <circle cx="578" cy="246" r="4" fill="#2b2118" />
    </g>
  );
}
