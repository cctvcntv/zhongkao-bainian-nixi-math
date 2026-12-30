import { useId } from 'react';

export type PetMood = 'idle' | 'focus' | 'pause' | 'celebrate';

const STAGE_TITLES = ['幼崽', '少年', '书童', '学长'];
const BODY_SCALES = [0.86, 0.93, 0.98, 1.02];

interface FocusPetProps {
  stageIndex?: number;
  mood?: PetMood;
  size?: number;
  className?: string;
}

/**
 * 陪学宠物「小π」：一只爱算题的小 π 精灵。
 * 形态 0 幼崽 → 1 少年（小芽 + 星星徽章）→ 2 书童（圆眼镜 + 摊开的书）→ 3 学长（围巾 + 毛笔）。
 */
export default function FocusPet({ stageIndex = 0, mood = 'idle', size = 200, className = '' }: FocusPetProps) {
  const s = Math.max(0, Math.min(3, Math.round(stageIndex || 0)));
  const scale = BODY_SCALES[s];
  const gid = `petBody-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const sleeping = mood === 'pause';
  const happy = mood === 'celebrate';

  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className={`pet-svg pet-stage-${s} ${className}`}
      data-mood={mood}
      role="img"
      aria-label={`陪学宠物小π · ${STAGE_TITLES[s]}`}
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fffaf0" />
          <stop offset="55%" stopColor="#ffeeda" />
          <stop offset="100%" stopColor="#ffd9b8" />
        </linearGradient>
      </defs>

      {/* 地面小影子 */}
      <ellipse cx="100" cy="184" rx="46" ry="7.5" fill="rgba(47,62,69,.12)" />

      {/* 庆祝时的小星星 */}
      {happy && (
        <g>
          <path className="pet-spark" d="M32 46 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4 z" fill="#f6b93b" />
          <path className="pet-spark d2" d="M166 34 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 z" fill="#ef7b63" />
          <path className="pet-spark d3" d="M174 80 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5 z" fill="#3fa98a" />
          <circle className="pet-spark d2" cx="34" cy="96" r="4" fill="#ef7b63" />
          <circle className="pet-spark d3" cx="158" cy="160" r="3.5" fill="#3fa98a" />
        </g>
      )}

      {/* 打瞌睡时的 Zzz */}
      {sleeping && (
        <g className="pet-zzz">
          <text x="144" y="58" fontSize="17">z</text>
          <text x="160" y="42" fontSize="21">z</text>
          <text x="176" y="26" fontSize="25">Z</text>
        </g>
      )}

      <g className="pet-bob">
        <g transform={`translate(100 176) scale(${scale}) translate(-100 -176)`}>
          {/* 小脚 */}
          <ellipse cx="76" cy="172" rx="14" ry="8" fill="#ffd9b8" stroke="#2f3e45" strokeWidth="4" />
          <ellipse cx="124" cy="172" rx="14" ry="8" fill="#ffd9b8" stroke="#2f3e45" strokeWidth="4" />

          {/* 小手 */}
          <g className="pet-arm pet-arm-l">
            <ellipse cx="34" cy="126" rx="11" ry="15" fill="#ffecd8" stroke="#2f3e45" strokeWidth="4" />
          </g>
          <g className="pet-arm pet-arm-r">
            <ellipse cx="166" cy="126" rx="11" ry="15" fill="#ffecd8" stroke="#2f3e45" strokeWidth="4" />
          </g>

          {/* 身体（圆滚滚的墨团子） */}
          <path
            className="pet-body"
            d="M100 34 C 138 34 164 64 164 108 C 164 150 136 176 100 176 C 64 176 36 150 36 108 C 36 64 62 34 100 34 Z"
            fill={`url(#${gid})`}
            stroke="#2f3e45"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          {/* 肚皮高光 */}
          <ellipse cx="100" cy="126" rx="46" ry="40" fill="#fffdf7" opacity=".5" />

          {/* 头顶小芽（随形态长大） */}
          <g className="pet-leaf">
            <path d="M100 38 C 100 28 100 22 100 16" stroke="#3f8f5e" strokeWidth="4.5" strokeLinecap="round" fill="none" />
            {s === 0 ? (
              <path d="M100 22 C 90 12 92 4 102 2 C 110 10 108 18 100 22 Z" fill="#4aa56d" />
            ) : (
              <>
                <path d="M100 24 C 88 8 70 8 64 18 C 76 28 90 30 100 24 Z" fill="#4aa56d" />
                <path d="M100 24 C 112 8 130 8 136 18 C 124 28 110 30 100 24 Z" fill="#3f8f5e" />
                {s >= 2 && <path d="M100 18 C 100 6 112 1 119 5 C 117 15 108 21 100 23 Z" fill="#66c088" />}
              </>
            )}
          </g>

          {/* 腮红 */}
          <ellipse cx="58" cy="120" rx="10" ry="6" fill="#ff9d8a" opacity=".55" />
          <ellipse cx="142" cy="120" rx="10" ry="6" fill="#ff9d8a" opacity=".55" />

          {/* 眼睛 */}
          {sleeping ? (
            <g stroke="#2f3a40" strokeWidth="4" strokeLinecap="round" fill="none">
              <path d="M69 104 Q78 111 87 104" />
              <path d="M113 104 Q122 111 131 104" />
            </g>
          ) : happy ? (
            <g stroke="#2f3a40" strokeWidth="4.4" strokeLinecap="round" fill="none">
              <path d="M68 106 Q78 94 88 106" />
              <path d="M112 106 Q122 94 132 106" />
            </g>
          ) : (
            <g className="pet-eyes">
              <g className="pet-eye">
                <ellipse cx="78" cy="104" rx="8.5" ry="10" fill="#2f3a40" />
                <circle cx="75" cy="100.5" r="2.8" fill="#fff" />
                <circle cx="81" cy="108" r="1.3" fill="#fff" opacity=".85" />
              </g>
              <g className="pet-eye">
                <ellipse cx="122" cy="104" rx="8.5" ry="10" fill="#2f3a40" />
                <circle cx="119" cy="100.5" r="2.8" fill="#fff" />
                <circle cx="125" cy="108" r="1.3" fill="#fff" opacity=".85" />
              </g>
            </g>
          )}

          {/* 专注时的小眉毛 */}
          {mood === 'focus' && (
            <g stroke="#2f3a40" strokeWidth="3.6" strokeLinecap="round">
              <path d="M66 88 L86 93" />
              <path d="M134 88 L114 93" />
            </g>
          )}

          {/* 嘴巴 */}
          {sleeping ? (
            <ellipse cx="100" cy="127" rx="4" ry="3.2" fill="#2f3a40" />
          ) : happy ? (
            <path d="M88 122 Q100 141 112 122 Z" fill="#e2765f" stroke="#2f3a40" strokeWidth="3" strokeLinejoin="round" />
          ) : (
            <path d={mood === 'focus' ? 'M94 126 Q100 131 106 126' : 'M92 125 Q100 132 108 125'} stroke="#2f3a40" strokeWidth="3.4" strokeLinecap="round" fill="none" />
          )}

          {/* 少年起：胸前星星徽章 */}
          {s >= 1 && !happy && (
            <path d="M140 142 l3.1 6.4 7 1 -5.1 4.9 1.2 7 -6.2 -3.3 -6.2 3.3 1.2 -7 -5.1 -4.9 7 -1 z" fill="#f6b93b" stroke="#d18f17" strokeWidth="1.8" strokeLinejoin="round" />
          )}

          {/* 书童起：圆眼镜 */}
          {s >= 2 && (
            <g className="pet-glasses" fill="rgba(255,255,255,.24)" stroke="#2f3e45" strokeWidth="3.2" strokeLinecap="round">
              <circle cx="78" cy="104" r="14" />
              <circle cx="122" cy="104" r="14" />
              <path d="M92 104 Q100 100 108 104" fill="none" />
              <path d="M64 101 L55 99" fill="none" />
              <path d="M136 101 L145 99" fill="none" />
            </g>
          )}

          {/* 书童：摊开的书 */}
          {s === 2 && (
            <g className="pet-book">
              <path d="M64 156 Q82 148 100 156 Q118 148 136 156 L136 175 Q118 169 100 177 Q82 169 64 175 Z" fill="#fffdf8" stroke="#2f3e45" strokeWidth="3.6" strokeLinejoin="round" />
              <path d="M100 156 L100 177" stroke="#2f3e45" strokeWidth="3" />
              <path d="M74 162 Q84 159 92 162 M74 168 Q84 165 92 168 M108 162 Q116 159 126 162 M108 168 Q116 165 126 168" stroke="#c9b79a" strokeWidth="2" fill="none" strokeLinecap="round" />
            </g>
          )}

          {/* 学长：红围巾 + 毛笔 */}
          {s === 3 && (
            <>
              <path d="M52 148 Q100 172 148 148" stroke="#e2573c" strokeWidth="11" fill="none" strokeLinecap="round" />
              <circle cx="148" cy="148" r="8.5" fill="#e2573c" stroke="#b93c26" strokeWidth="2.5" />
              <g className="pet-brush">
                <path d="M160 138 L180 96" stroke="#a56a3a" strokeWidth="6" strokeLinecap="round" />
                <path d="M180 96 L186 82" stroke="#2f3a40" strokeWidth="7.5" strokeLinecap="round" />
              </g>
            </>
          )}
        </g>
      </g>
    </svg>
  );
}

export { STAGE_TITLES as PET_STAGE_TITLES };
