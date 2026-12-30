import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, Eye, Sparkles, Brain, RotateCcw, CheckCircle2, XCircle, HelpCircle, Zap, ArrowRight, Keyboard, RefreshCw, Image, BookOpen, Repeat2, Target, Volume2, Layers,
} from 'lucide-react';
import { apiGet, apiPost, speakText, stopSpeak, refreshShell } from '../api';
import { Loading, Badge, Ring, Empty, useToast } from '../components/ui';
import ReciteArt from '../components/ReciteArt';

const MODES = [
  { id: 'mixed', label: '混合模式', desc: '先清到期，再学新公式' },
  { id: 'review', label: '到期复习', desc: '只复习到期的条目' },
  { id: 'new', label: '图景新记', desc: '只学还没见过的公式卡' },
];
const KIND_LABEL: Record<string, string> = { gongshi: '公式定理', gainian: '概念定义', jielun: '常用结论', moxing: '几何模型', yicuo: '易错陷阱', sixiang: '思想方法', fangfa: '解题方法', yingyong: '应用模型', jisuan: '速算技巧', shihua: '数学史话' };
const HOOKS = [
  { k: 'image', label: '画面', icon: Image },
  { k: 'story', label: '推导', icon: BookOpen },
  { k: 'rhyme', label: '口诀', icon: Repeat2 },
  { k: 'exam', label: '考点', icon: Target },
];
const RATINGS = [
  { r: 1, label: '忘记', hint: '完全想不起来', tone: 'again', icon: XCircle },
  { r: 2, label: '模糊', hint: '有印象但不确定', tone: 'hard', icon: HelpCircle },
  { r: 3, label: '记住', hint: '想了一下能说出', tone: 'good', icon: CheckCircle2 },
  { r: 4, label: '秒答', hint: '脱口而出', tone: 'easy', icon: Zap },
];

export default function StudyPage() {
  const nav = useNavigate();
  const toast = useToast();
  const [sp] = useSearchParams();
  const initialMode = ['mixed', 'review', 'new'].includes(String(sp.get('mode'))) ? String(sp.get('mode')) : 'mixed';
  const kind = String(sp.get('kind') || '');
  const [mode, setMode] = useState(initialMode);
  const [queue, setQueue] = useState<any[]>([]);
  const [counts, setCounts] = useState<any>(null);
  const [idx, setIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [hook, setHook] = useState('image');
  const [busy, setBusy] = useState(false);
  const [finished, setFinished] = useState(false);
  const [session, setSession] = useState({ done: 0, newCount: 0, reviewCount: 0, xp: 0, ratings: [0, 0, 0, 0], requeued: 0 });
  const cardStartRef = useRef(Date.now());
  const requeuedRef = useRef<Set<string>>(new Set());

  const load = useCallback(async (m: string) => {
    setLoading(true); setErr(''); setFinished(false);
    try {
      const qs = new URLSearchParams({ mode: m, limit: '16' });
      if (kind) qs.set('kind', kind);
      const d = await apiGet(`/api/study/queue?${qs.toString()}`);
      setQueue(d.items || []); setCounts(d.counts || null); setIdx(0);
      setSession({ done: 0, newCount: 0, reviewCount: 0, xp: 0, ratings: [0, 0, 0, 0], requeued: 0 });
      requeuedRef.current = new Set();
    } catch (e: any) { setErr(e.message); } finally { setLoading(false); }
  }, [kind]);

  useEffect(() => { load(mode); return () => stopSpeak(); }, [mode, load]);

  const current = queue[idx] || null;

  useEffect(() => {
    if (!current) return;
    setRevealed(false);
    cardStartRef.current = Date.now();
    setHook('image');
    stopSpeak();
  }, [idx, queue]); // eslint-disable-line react-hooks/exhaustive-deps

  const rate = useCallback(async (rating: number) => {
    if (busy || !revealed || !current) return;
    setBusy(true);
    const itemId = current.item.id;
    const responseMs = Date.now() - cardStartRef.current;
    try {
      const res = await apiPost(`/api/recite/${encodeURIComponent(itemId)}/review`, { rating, responseMs });
      const isNew = !!current.isNew;
      setSession((s) => ({
        ...s, done: s.done + 1, newCount: s.newCount + (isNew ? 1 : 0), reviewCount: s.reviewCount + (isNew ? 0 : 1),
        xp: s.xp + (res.xpEarned || 0), ratings: s.ratings.map((v, i) => (i === rating - 1 ? v + 1 : v)),
        requeued: s.requeued + (res.requeue ? 1 : 0),
      }));
      let nextQueue = queue;
      if (res.requeue && !requeuedRef.current.has(itemId)) {
        requeuedRef.current.add(itemId);
        nextQueue = [...queue, { ...current, isNew: false, memory: res.memory, preview: res.preview }];
        toast('没关系，这一条会在本轮最后再出现一次', 'info');
      } else if (rating >= 3) {
        toast(`处理好了，下次复习在 ${res.memory?.intervalLabel || '稍后'}`, 'success');
      }
      if (idx + 1 < nextQueue.length) { setQueue(nextQueue); setIdx(idx + 1); }
      else { setQueue(nextQueue); setFinished(true); }
      refreshShell();
    } catch (e: any) { toast(e.message || '提交失败'); }
    setBusy(false);
  }, [busy, revealed, current, queue, idx, toast]);

  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (finished || !current) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') { e.preventDefault(); if (!revealed) setRevealed(true); return; }
      if (revealed && ['1', '2', '3', '4'].includes(e.key)) { e.preventDefault(); rate(Number(e.key)); }
    };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [current, revealed, rate, finished]);

  const switchMode = (m: string) => {
    if (m === mode) return;
    setMode(m);
    const next = new URLSearchParams(sp); next.set('mode', m); nav(`/study?${next.toString()}`, { replace: true });
  };
  const againReset = () => { load(mode); refreshShell(); };

  if (loading) return <div className="card"><Loading text="正在按遗忘曲线挑出这一轮该记的公式卡…" /></div>;
  if (err) return <div className="card">加载失败：{err} <button className="btn btn-soft btn-sm" onClick={() => load(mode)}>重试</button></div>;

  const wc = counts || {};
  const totalInQueue = queue.length;
  const progress = totalInQueue ? Math.min(1, idx / totalInQueue) : 0;

  return (
    <div className="study-page">
      <div className="study-top">
        <button className="link-btn" onClick={() => nav(kind ? `/recite?kind=${kind}` : '/recite')}><ArrowLeft size={16} /> 公式馆{kind ? ` · ${KIND_LABEL[kind]}` : ''}</button>
        <div className="study-modes">
          {MODES.map((m) => <button key={m.id} className={`study-mode ${mode === m.id ? 'active' : ''}`} onClick={() => switchMode(m.id)} title={m.desc}>{m.label}</button>)}
        </div>
        <div className="study-top-stats">
          <span><b>{session.xp}</b> XP</span>
          <span>本轮 <b>{session.done}</b></span>
          <span className="hide-mobile">今日新记 <b>{Math.min((wc.recNewToday || 0) + session.newCount, wc.newTarget || 0)}</b>/{wc.newTarget || 8}</span>
        </div>
      </div>

      {finished ? (
        <div className="study-finish">
          <div className="finish-art"><Ring value={1} size={150} stroke={12} color="#e2b45a" track="rgba(255,255,255,.14)"><div><div className="ring-num" style={{ fontSize: 40 }}>{session.done}</div><div className="ring-cap">本轮完成</div></div></Ring></div>
          <div className="finish-body">
            <div className="finish-title">这一轮，公式又记牢了一点。</div>
            <div className="finish-sub">新记 {session.newCount} 张 · 复习 {session.reviewCount} 次 · 获得 {session.xp} XP{session.requeued > 0 ? ` · ${session.requeued} 张已重排到本轮末尾` : ''}</div>
            <div className="finish-ratings">
              {RATINGS.map((r) => <div key={r.r} className={`finish-rating tone-${r.tone}`}><b>{session.ratings[r.r - 1]}</b><span>{r.label}</span></div>)}
            </div>
            <div className="finish-actions">
              <button className="btn btn-light btn-lg" onClick={againReset}><RefreshCw size={16} /> 再记一组</button>
              <button className="btn btn-outline-light" onClick={() => nav('/memory')}><Brain size={16} /> 记忆实验室</button>
              <button className="btn btn-outline-light" onClick={() => nav('/reading')}>去精讲一题 <ArrowRight size={15} /></button>
            </div>
            <div className="finish-tip">下一轮到期条目会按刚刚的评分自动排好；睡觉也是记忆的一部分，今晚别再熬夜硬背。</div>
          </div>
        </div>
      ) : !current ? (
        <div className="card">
          <Empty
            title={mode === 'review' ? '今日到期条目已清空' : mode === 'new' && wc.newRemaining === 0 ? '今日新记目标已完成' : '暂时没有可记的公式卡'}
            desc={mode === 'review' ? '没有需要立刻复习的条目。可以切到“图景新记”继续，或去记忆实验室看看未来几天的复习负载。' : '可以切换模式，或去记忆实验室查看记忆状态。'}
          >
            <div className="row" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={() => switchMode('new')}><Sparkles size={15} /> 图景新记</button>
              <button className="btn btn-ghost" onClick={() => switchMode('mixed')}>混合模式</button>
              <button className="btn btn-ghost" onClick={() => nav('/memory')}><Brain size={15} /> 记忆实验室</button>
            </div>
          </Empty>
        </div>
      ) : (() => {
        const item = current.item;
        const prog = current.memory;
        const isNew = current.isNew;
        const hooks = item.hooks || {};
        const methods = HOOKS.filter((h) => hooks[h.k]);
        const activeHook = methods.find((h) => h.k === hook) || methods[0];
        const preview = current.preview || {};
        return (
          <>
            <div className="study-progress-row">
              <div className="study-progress"><div style={{ width: `${Math.round(progress * 100)}%` }} /></div>
              <div className="study-count">本轮 {Math.min(idx + 1, totalInQueue)} / {totalInQueue} · 到期 {wc.due || 0} · 新内容剩余 {wc.newRemaining ?? 0}</div>
            </div>

            <div className="study-card">
              <div className="study-art-col">
                <ReciteArt scene={item.scene} palette={item.palette} caption={item.caption} glyph={String(item.front || item.title || '').slice(0, 1)} className="study-art" />
                <div className="study-art-badges">
                  {isNew ? <Badge tone="amber">新内容 · 第一次见</Badge> : <Badge tone={prog?.retrievability < 0.8 ? 'red' : 'violet'}>到期复习 · 保持率 {Math.round((prog?.retrievability || 0) * 100)}%</Badge>}
                  <Badge tone="coral">{KIND_LABEL[item.kind] || item.kind}</Badge>
                </div>
                <div className="study-art-tip"><Eye size={13} /> 先把画面看进去，再记公式：画面越具体、越反常，越不容易忘。</div>
              </div>

              <div className="study-info-col">
                <div className="study-word-head">
                  <div>
                    <div className="study-word" style={{ fontSize: 30, fontStyle: 'normal', lineHeight: 1.35 }}>{item.title}</div>
                    <div className="row" style={{ gap: 10, marginTop: 5, flexWrap: 'wrap' }}>
                      <span className="study-ph">{item.source}</span>
                      <button className="btn btn-soft btn-sm" onClick={() => speakText(item.front)}><Volume2 size={14} /> 朗读</button>
                      {(item.tags || []).slice(0, 2).map((t: string) => <Badge key={t} tone="violet">{t}</Badge>)}
                    </div>
                  </div>
                  {prog && (
                    <div className="study-mem-chip">
                      <span>稳定性 <b>{prog.stability}</b> 天</span>
                      <span>难度 <b>{prog.difficulty}</b></span>
                      <span>复习 <b>{prog.reps}</b> 次</span>
                    </div>
                  )}
                </div>

                {!revealed ? (
                  <div className="recall-box">
                    <div className="recall-icon"><Brain size={26} /></div>
                    <div style={{ fontFamily: 'var(--serif)', fontSize: 21, fontWeight: 700, color: '#fff8ec', lineHeight: 1.6 }}>{item.prompt}</div>
                    <div className="recall-sub">想不起来也没关系——正是“想一下”的努力，让下一次记得更牢。{!isNew && `上次复习后已过 ${prog?.intervalLabel || '一段时间'}。`}</div>
                    <button className="btn btn-primary btn-lg" onClick={() => setRevealed(true)}><Eye size={17} /> 显示答案与记忆钩子 <span className="kbd kbd-light">Space</span></button>
                  </div>
                ) : (
                  <div className="study-reveal">
                    <div className="study-meaning" style={{ fontFamily: 'var(--serif)', fontSize: 22, lineHeight: 1.65 }}>{item.answer}</div>
                    {item.zh && <div className="study-core">{item.zh}</div>}
                    {item.core && <div className="study-compare" style={{ marginTop: 6 }}><b>记忆核心：</b>{item.core}</div>}

                    <div className="method-tabs mt-3">
                      {methods.map((h) => <button key={h.k} className={`method-tab ${activeHook?.k === h.k ? 'active' : ''}`} onClick={() => setHook(h.k)}><h.icon size={13} style={{ verticalAlign: -2, marginRight: 3 }} />{h.label}</button>)}
                    </div>
                    {activeHook && (
                      <div className={`method-panel method-${activeHook.k}`}>
                        <div className="method-text">{hooks[activeHook.k]}</div>
                      </div>
                    )}
                    {(item.traps || []).length > 0 && (
                      <div className="trap-chips" style={{ marginTop: 10 }}>
                        {item.traps.map((t: string) => <span key={t} className="trap-chip" style={{ background: 'rgba(255,255,255,.08)', borderColor: 'rgba(255,255,255,.14)', color: '#ffd58a' }}>{t}</span>)}
                      </div>
                    )}
                  </div>
                )}

                <div className={`rating-zone ${!revealed ? 'is-locked' : ''}`}>
                  <div className="rating-head">
                    <span>{revealed ? '你刚才回忆得怎么样？按真实感受选，系统才知道下次什么时候找你' : '先看答案，再诚实评分'}</span>
                    {revealed && <span className="tiny muted"><Keyboard size={12} style={{ verticalAlign: -2 }} /> 键盘 1–4 也可以</span>}
                  </div>
                  <div className="rating-grid">
                    {RATINGS.map((r) => {
                      const Icon = r.icon;
                      return (
                        <button key={r.r} className={`rating-btn tone-${r.tone}`} disabled={!revealed || busy} onClick={() => rate(r.r)} title={r.hint}>
                          <span className="rating-kbd">{r.r}</span>
                          <span className="rating-main"><Icon size={18} /><b>{r.label}</b></span>
                          <span className="rating-next">{preview?.[r.r]?.label ? `${preview[r.r].label}后` : r.hint}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
            <div className="study-foot">
              <Layers size={14} /> 评分会立刻更新难度 D、稳定性 S 与下次到期时间；1 = 10 分钟后本轮再见，2–4 按 90% 保持率拉长间隔。当前模型：R(t) = (1 + 19/81 · t/S)^(-0.5)。
            </div>
          </>
        );
      })()}
    </div>
  );
}
