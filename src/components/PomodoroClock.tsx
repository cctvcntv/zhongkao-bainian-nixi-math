import { useId } from 'react';

export type PomoState = 'idle' | 'running' | 'paused' | 'done' | 'break';

const LABELS: Record<PomoState, string> = {
  idle: '准备开始',
  running: '专注中',
  paused: '已暂停',
  done: '番茄熟了',
  break: '小憩中',
};

interface PomodoroClockProps {
  totalSec: number;
  leftSec: number;
  state?: PomoState;
  size?: number;
}

/** 可爱番茄钟：一只会呼吸的番茄 + 圆环进度 + 表情变化 */
export default function PomodoroClock({ totalSec, leftSec, state = 'idle', size = 280 }: PomodoroClockProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const gid = `pomoRed-${uid}`;
  const cid = `pomoCream-${uid}`;
  const total = Math.max(1, totalSec);
  const left = Math.max(0, Math.min(total, leftSec));
  const progress = Math.max(0, Math.min(1, 1 - left / total));
  const r = 100;
  const circ = 2 * Math.PI * r;
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  const done = state === 'done';
  const paused = state === 'paused';
  const sleepy = paused;
  const label = state === 'break' && left === 0 ? '休息结束' : LABELS[state];

  return (
    <div className={`pomo-clock is-${state}`} style={{ width: size, height: size }} role="timer" aria-label={`番茄钟 ${mm}:${ss} ${label}`}>
      <svg viewBox="0 0 260 260" width={size} height={size}>
        <defs>
          <radialGradient id={gid} cx="35%" cy="28%" r="85%">
            <stop offset="0%" stopColor="#ff9a7c" />
            <stop offset="52%" stopColor="#f0674a" />
            <stop offset="100%" stopColor="#d94a31" />
          </radialGradient>
          <radialGradient id={cid} cx="50%" cy="38%" r="75%">
            <stop offset="0%" stopColor="#fffdf8" />
            <stop offset="100%" stopColor="#fff0e2" />
          </radialGradient>
        </defs>

        <g className="pomo-tomato">
          {/* 番茄身体 */}
          <circle cx="130" cy="130" r="112" fill={`url(#${gid})`} stroke="#c7432d" strokeWidth="3" />
          {/* 高光 */}
          <ellipse cx="76" cy="64" rx="30" ry="13" transform="rotate(-38 76 64)" fill="#fff" opacity=".26" />
          <circle cx="52" cy="100" r="5" fill="#fff" opacity=".22" />
          {/* 奶白脸盘 */}
          <circle cx="130" cy="130" r="88" fill={`url(#${cid})`} />
          {/* 进度环 */}
          <circle cx="130" cy="130" r={r} fill="none" stroke="rgba(255,255,255,.3)" strokeWidth="10" />
          <circle
            className="pomo-ring"
            cx="130"
            cy="130"
            r={r}
            fill="none"
            stroke="#ffeaae"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={circ * (1 - progress)}
            transform="rotate(-90 130 130)"
          />
        </g>

        {/* 番茄蒂与小叶子 */}
        <g className="pomo-leaves" transform="translate(130 22)">
          <path d="M0 0 C 2 -10 7 -16 13 -19" stroke="#3f8f5e" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M0 0 C -18 -14 -36 -9 -39 3 C -24 10 -9 8 0 0 Z" fill="#4aa56d" />
          <path d="M0 0 C 18 -14 36 -9 39 3 C 24 10 9 8 0 0 Z" fill="#3f8f5e" />
          <path d="M0 0 C -11 -18 -1 -29 12 -31 C 17 -18 10 -6 0 0 Z" fill="#5cb97c" />
        </g>

        {/* 表情 */}
        {done ? (
          <g stroke="#3a2a28" strokeWidth="4.6" strokeLinecap="round" fill="none">
            <path d="M95 104 Q104 92 113 104" />
            <path d="M147 104 Q156 92 165 104" />
          </g>
        ) : sleepy ? (
          <g stroke="#3a2a28" strokeWidth="4.2" strokeLinecap="round" fill="none">
            <path d="M96 102 Q104 110 112 102" />
            <path d="M148 102 Q156 110 164 102" />
          </g>
        ) : (
          <g className="pomo-eyes">
            <g className="pomo-eye">
              <ellipse cx="104" cy="100" rx="6.5" ry="8.5" fill="#3a2a28" />
              <circle cx="101.6" cy="96.8" r="2.4" fill="#fff" />
              <circle cx="106.4" cy="103.2" r="1.1" fill="#fff" opacity=".85" />
            </g>
            <g className="pomo-eye">
              <ellipse cx="156" cy="100" rx="6.5" ry="8.5" fill="#3a2a28" />
              <circle cx="153.6" cy="96.8" r="2.4" fill="#fff" />
              <circle cx="158.4" cy="103.2" r="1.1" fill="#fff" opacity=".85" />
            </g>
          </g>
        )}
        <ellipse cx="86" cy="117" rx="10" ry="5.5" fill="#ff9d8a" opacity=".5" />
        <ellipse cx="174" cy="117" rx="10" ry="5.5" fill="#ff9d8a" opacity=".5" />

        {/* 时间与状态 */}
        <text x="130" y="153" textAnchor="middle" className="pomo-time">{mm}:{ss}</text>
        <text x="130" y="174" textAnchor="middle" className="pomo-label">{label}</text>
        {done ? (
          <path d="M117 185 Q130 202 143 185 Z" fill="#e2765f" stroke="#3a2a28" strokeWidth="3" strokeLinejoin="round" />
        ) : sleepy ? (
          <ellipse cx="130" cy="190" rx="4.2" ry="3.4" fill="#3a2a28" />
        ) : (
          <path d="M120 187 Q130 195 140 187" stroke="#3a2a28" strokeWidth="3.4" strokeLinecap="round" fill="none" />
        )}
      </svg>
    </div>
  );
}
