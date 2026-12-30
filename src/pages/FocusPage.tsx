import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Timer, Sparkles, Smartphone, Coffee, Check, Volume2, VolumeX, ArrowRight, BookOpen } from 'lucide-react';
import { apiGet, apiPost, refreshShell } from '../api';
import { PageHead, Loading, Badge, useToast, Bar } from '../components/ui';
import FocusPet, { type PetMood } from '../components/FocusPet';
import PomodoroClock, { type PomoState } from '../components/PomodoroClock';

interface PetStage { index: number; at: number; title: string; name: string }
interface FocusState {
  pet: {
    name: string; xp: number; stage: string; stageIndex: number; stageTitle: string; stageCount?: number; stages?: PetStage[];
    caption: string; nextAt: number | null; nextName: string; nextTitle?: string; toNext: number;
    totalSessions: number; totalMinutes: number; lastFocusDate: string;
  };
  todayMinutes: number; todaySessions: number; weekMinutes: number; weekSessions: number; suggest: number;
}

const PRESETS = [15, 25, 40];
const BREAK_MINUTES = 5;
const STAGE_FALLBACK = [
  { index: 0, at: 0, title: '幼崽', name: '小π（幼崽）' },
  { index: 1, at: 60, title: '少年', name: '小π（少年）' },
  { index: 2, at: 180, title: '书童', name: '小π（书童）' },
  { index: 3, at: 420, title: '学长', name: '小π（学长）' },
];

const LINES: Record<PetMood, string[]> = {
  idle: ['准备好了吗？我先把书翻到第一页。', '25 分钟，只做一件事。', '你坐下来，我就开工。'],
  focus: ['你写，我守着。', '走神了也没关系，把念头写下来，再回来。', '别急，我们一题一题来。'],
  pause: ['歇口气吧，喝口水再回来。', '停一下不是放弃，是换气。'],
  celebrate: ['番茄熟啦！起来伸个懒腰，看看远处。', '这一轮，你真的坐住了。'],
};

function playChime() {
  try {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((f, i) => {
      const t = ctx.currentTime + i * 0.16;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.44);
    });
    window.setTimeout(() => { try { ctx.close(); } catch { /* ignore */ } }, 1400);
  } catch { /* 浏览器不支持时静默 */ }
}

export default function FocusPage() {
  const toast = useToast();
  const [state, setState] = useState<FocusState | null>(null);
  const [phase, setPhase] = useState<'focus' | 'break'>('focus');
  const [focusLen, setFocusLen] = useState(25);
  const [minutes, setMinutes] = useState(25);
  const [left, setLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const inited = useRef(false);
  const soundRef = useRef(true);

  useEffect(() => {
    try { const saved = window.localStorage.getItem('zk_focus_sound'); if (saved === 'off') setSoundOn(false); } catch { /* ignore */ }
  }, []);
  useEffect(() => {
    soundRef.current = soundOn;
    try { window.localStorage.setItem('zk_focus_sound', soundOn ? 'on' : 'off'); } catch { /* ignore */ }
  }, [soundOn]);

  const load = useCallback(() => {
    apiGet<FocusState>('/api/focus').then((d) => {
      setState(d);
      if (!inited.current) {
        inited.current = true;
        const sug = d.suggest || 25;
        setFocusLen(sug); setMinutes(sug); setLeft(sug * 60);
      }
    }).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [load]);

  // 倒计时
  useEffect(() => {
    if (!running) return undefined;
    const id = window.setInterval(() => {
      setLeft((v) => {
        if (v <= 1) {
          window.clearInterval(id);
          setRunning(false);
          if (phase === 'focus') {
            setDone(true);
            if (soundRef.current) playChime();
          }
          return 0;
        }
        return v - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, phase]);

  // 小憩结束：自动回到专注模式
  useEffect(() => {
    if (phase !== 'break' || left !== 0) return;
    const id = window.setTimeout(() => {
      setPhase('focus'); setMinutes(focusLen); setLeft(focusLen * 60); setDone(false);
      toast('小憩结束，回来啦～');
      if (soundRef.current) playChime();
    }, 900);
    return () => window.clearTimeout(id);
  }, [phase, left, focusLen, toast]);

  const pick = (m: number) => {
    setPhase('focus'); setFocusLen(m); setMinutes(m); setLeft(m * 60); setRunning(false); setDone(false);
  };
  const startBreak = () => {
    setPhase('break'); setMinutes(BREAK_MINUTES); setLeft(BREAK_MINUTES * 60); setDone(false); setRunning(true);
  };
  const endBreak = () => {
    setRunning(false); setPhase('focus'); setMinutes(focusLen); setLeft(focusLen * 60); setDone(false);
  };
  const reset = () => { setRunning(false); setDone(false); setLeft(minutes * 60); };

  const spent = Math.max(0, Math.round((minutes * 60 - left) / 60));
  const gain = Math.max(2, Math.round(minutes / 5) + 2);

  const finish = async () => {
    if (phase === 'break') { endBreak(); return; }
    if (spent < 1) { toast('至少专注 1 分钟再记录哦'); return; }
    setSaving(true);
    try {
      const d = await apiPost('/api/focus', { minutes: spent, mode: 'focus', ref: 'pomodoro' });
      setState(d.focus);
      toast(`完成 ${spent} 分钟专注，${d.focus.pet.name} 涨了 ${d.petXp} 点经验`, 'success');
      setPhase('focus'); setMinutes(focusLen); setLeft(focusLen * 60); setRunning(false); setDone(false);
      refreshShell();
    } catch (e: any) { toast(e.message || '记录失败'); }
    setSaving(false);
  };

  if (!state) return <div className="card"><Loading text="正在叫醒小π…" /></div>;
  const p = state.pet;
  const stageIdx = p.stageIndex ?? 0;
  const stages = p.stages?.length === 4 ? p.stages : STAGE_FALLBACK;
  const curAt = stages[Math.min(stageIdx, stages.length - 1)]?.at ?? 0;
  const nextGap = p.nextAt ? Math.max(1, p.nextAt - p.xp) : 0;
  const stageProgress = p.nextAt ? Math.min(1, Math.max(0, (p.xp - curAt) / Math.max(1, p.nextAt - curAt))) : 1;
  const estSessions = Math.max(1, Math.ceil(nextGap / 7));
  const started = left < minutes * 60;
  const elapsed = minutes * 60 - left;
  const petMood: PetMood = done ? 'celebrate' : phase === 'break' ? 'pause' : running ? 'focus' : started ? 'pause' : 'idle';
  const pomoState: PomoState = done ? 'done' : phase === 'break' ? 'break' : running ? 'running' : started ? 'paused' : 'idle';
  const lines = LINES[petMood];
  const line = lines[Math.floor(elapsed / 20) % lines.length];

  return (
    <div>
      <PageHead
        title="专注自习室"
        sub="初中生一次专注大约 20 分钟就会开始走神，这很正常。用番茄钟把任务切块：专注一段，起身活动几分钟，再回来。小π会陪你一起攒经验。"
        actions={<div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <Badge tone="amber">今日 {state.todayMinutes} 分钟</Badge>
          <Badge tone="green">本周 {state.weekMinutes} 分钟</Badge>
        </div>}
      />

      <div className="focus-stage">
        <div className="focus-floats" aria-hidden="true">
          <span className="ff-cloud c1" /><span className="ff-cloud c2" /><span className="ff-cloud c3" />
          <span className="ff-dot d1" /><span className="ff-dot d2" /><span className="ff-dot d3" />
        </div>
        <div className="focus-stage-inner">
          <div className="focus-timer-col">
            <PomodoroClock totalSec={minutes * 60} leftSec={left} state={pomoState} size={282} />

            <div className="focus-presets">
              {PRESETS.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`focus-pomo-chip ${phase === 'focus' && focusLen === m && !done ? 'active' : ''}`}
                  onClick={() => pick(m)}
                  disabled={running}
                >
                  {m} 分钟
                </button>
              ))}
              {phase === 'focus' && !running && !done && (
                <button type="button" className="focus-pomo-chip break" onClick={startBreak}><Coffee size={13} /> 小憩 5 分钟</button>
              )}
            </div>

            <div className="focus-controls">
              {phase === 'break' ? (
                <>
                  {!running ? (
                    <button className="btn btn-primary" onClick={() => setRunning(true)}><Play size={16} /> 开始小憩</button>
                  ) : (
                    <button className="btn btn-soft" onClick={() => setRunning(false)}><Pause size={16} /> 暂停</button>
                  )}
                  <button className="btn btn-ghost" onClick={endBreak}><ArrowRight size={15} /> 回到专注</button>
                </>
              ) : !done ? (
                <>
                  {!running ? (
                    <button className="btn btn-primary" onClick={() => { setRunning(true); }} disabled={left === 0}>
                      <Play size={16} /> {started ? '继续专注' : '开始专注'}
                    </button>
                  ) : (
                    <button className="btn btn-soft" onClick={() => setRunning(false)}><Pause size={16} /> 暂停</button>
                  )}
                  <button className="btn btn-ghost" onClick={reset} disabled={!started}><RotateCcw size={15} /> 重置</button>
                  <button className="btn btn-soft" onClick={finish} disabled={saving || spent < 1}>
                    <Timer size={15} /> {saving ? '记录中…' : '提前结束并记录'}
                  </button>
                </>
              ) : (
                <>
                  <button className="btn btn-primary" onClick={finish} disabled={saving}>
                    <Check size={16} /> {saving ? '记录中…' : `收下这 ${minutes} 分钟（+${gain} 经验）`}
                  </button>
                  <button className="btn btn-soft" onClick={startBreak}><Coffee size={15} /> 小憩 5 分钟</button>
                </>
              )}
              <button
                type="button"
                className="focus-sound"
                onClick={() => setSoundOn((v) => !v)}
                title={soundOn ? '关闭结束提示音' : '开启结束提示音'}
                aria-label={soundOn ? '关闭提示音' : '开启提示音'}
              >
                {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>
            </div>

            <div className="focus-hint">
              {done
                ? '番茄熟啦！先收下这一轮，再起身活动 3–5 分钟。'
                : phase === 'break'
                  ? '离开座位，看看远处、喝口水。不要用「刷手机」当休息。'
                  : running
                    ? '这一轮只做一件事：只背 4 条 / 只读一段 / 只做 3 道题。'
                    : '点「开始专注」，小π会陪你一起。'}
            </div>
          </div>

          <div className="focus-pet-col">
            <div className="focus-speech" key={line}>{line}</div>
            <div className="focus-pet-stage">
              <FocusPet stageIndex={stageIdx} mood={petMood} size={218} />
            </div>
            <div className="focus-pet-name">{p.stage || `${p.name}（${p.stageTitle || '幼崽'}）`}</div>
            <div className="focus-pet-caption">{p.caption}</div>
            <div className="focus-xp">
              <div className="row between tiny"><span className="muted">经验值</span><span className="strong">{p.xp}{p.nextAt ? ` / ${p.nextAt}` : '（满级）'}</span></div>
              <div className="mt-1"><Bar value={stageProgress} color="var(--violet)" height={9} /></div>
              {p.nextAt ? (
                <div className="tiny muted mt-1">再攒 {nextGap} 点经验（约 {estSessions} 次 25 分钟），就长成「{p.nextName}」</div>
              ) : (
                <div className="tiny muted mt-1">已经是最高形态了，它开始反过来提醒你休息。</div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="focus-below">
        <div className="card focus-growth">
          <div className="row between wrap" style={{ gap: 10 }}>
            <div>
              <div className="card-title"><Sparkles size={17} style={{ color: 'var(--coral)' }} /> 小π的成长册</div>
              <div className="card-sub">每一次坐下来，都会变成它的经验值；形态会随专注总时长进化。</div>
            </div>
            <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
              <Badge tone="blue">累计 {p.totalSessions} 次</Badge>
              <Badge tone="green">{p.totalMinutes} 分钟</Badge>
              <Badge tone="amber">今日 {state.todaySessions} 次</Badge>
            </div>
          </div>

          <div className="pet-road">
            {stages.map((s) => {
              const active = s.index === stageIdx;
              const unlocked = s.index <= stageIdx;
              return (
                <div key={s.index} className={`pet-road-item ${active ? 'active' : ''} ${unlocked ? 'unlocked' : 'locked'}`}>
              <FocusPet stageIndex={s.index} mood={active ? 'celebrate' : 'idle'} size={58} />
                  <div className="pet-road-title">{s.title}</div>
                  <div className="pet-road-need">{active ? '当前形态' : `${s.at} 经验`}</div>
                </div>
              );
            })}
          </div>

          <div className="small muted" style={{ marginTop: 12, lineHeight: 1.8 }}>
            小π不是游戏奖励，而是一个提醒：你已经连续坐下来了，值得被看见。专注记录会同步到「今日学习」与「学情报告」，也计入 XP。
          </div>
        </div>

        <div className="grid" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-title"><BookOpen size={16} style={{ color: 'var(--teal)' }} /> 怎么用最有效</div>
            <ul className="md-ul">
              <li>开始前只定一件事：这一轮只背 4 条 / 只读一段 / 只做 3 道题。任务越具体，越容易开始。</li>
              <li>手机放到看不见的地方（抽屉、另一个房间）——靠意志力忍，通常忍不过 10 分钟。</li>
              <li>结束后一定要起身：走动 3–5 分钟，喝水，看远处。不要用“刷手机”当休息。</li>
              <li>每天 2–3 轮就够了。与其硬撑 2 小时，不如认真做 3 个 25 分钟。</li>
            </ul>
          </div>

          <div className="card">
            <div className="card-title"><Smartphone size={16} style={{ color: 'var(--violet)' }} /> 分心记录</div>
            <div className="small muted">如果你刚才走神了，不用自责。把它写下来，下一次就知道该防什么。</div>
            <ul className="md-ul">
              <li>常见分心源：手机通知、想查一个词、想起没回的消息、椅子不舒服。</li>
              <li>对策：把“想查的词”写在草稿纸角落，专注结束后统一查。</li>
              <li>对策：手机静音 + 反面朝下，只保留计时器声音。</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
