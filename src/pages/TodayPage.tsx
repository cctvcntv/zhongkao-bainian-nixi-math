import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ResponsiveContainer, BarChart, Bar, XAxis, Tooltip, CartesianGrid, Cell } from 'recharts';
import { ArrowRight, BookOpen, CheckCircle2, Clock3, Flame, RotateCcw, Sparkles, Target, Trophy, Zap, ChevronRight, Brain, Library, ClipboardCheck, Compass, Feather, ArrowUpRight, MapPin } from 'lucide-react';
import { apiGet, greeting, todayLabel } from '../api';
import { Loading, Ring, Bar as MiniBar } from '../components/ui';
import ReciteArt from '../components/ReciteArt';
import FocusPet from '../components/FocusPet';

const RING_ICONS: Record<string, any> = { review: RotateCcw, new: Sparkles, reading: BookOpen, practice: ClipboardCheck };
const KIND_NAME: Record<string, string> = { gongshi: '公式定理', gainian: '概念定义', jielun: '常用结论', moxing: '几何模型', yicuo: '易错陷阱', sixiang: '思想方法', fangfa: '解题方法', yingyong: '应用模型', jisuan: '速算技巧', shihua: '数学史话' };

export default function TodayPage() {
  const nav = useNavigate();
  const [today, setToday] = useState<any>(null);
  const [err, setErr] = useState('');

  useEffect(() => { apiGet('/api/today').then(setToday).catch((e) => setErr(e.message)); }, []);

  if (err) return <div className="card">加载失败：{err}</div>;
  if (!today) return <div className="card"><Loading text="正在读取记忆状态，安排今日计划…" /></div>;

  const { summary, rings, progress, forecast, dueList, todayItem, todayReading, todayPlaybook, todaySample, target } = today;
  const nextRing = rings.find((r: any) => r.total > 0 && r.done < r.total) || rings[0];
  const maxDue = Math.max(1, ...forecast.map((d: any) => d.due));
  const chartData = forecast.map((d: any) => ({ ...d, fill: d.isToday ? '#2a6f97' : d.due > 0 ? '#5b7fa6' : '#e3eaf2' }));
  const allDone = rings.filter((r: any) => r.total > 0).every((r: any) => r.done >= r.total);
  const glyph = String(todayItem.front || todayItem.title || '').slice(0, 1);

  return (
    <div>
      <div className="hero today-hero">
        <div className="hero-bgword">TODAY</div>
        <div className="hero-inner">
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div className="hero-greet">{todayLabel()} · {greeting()}，{summary.userName}</div>
            <div className="hero-title">
              {allDone ? '今日闭环已完成，可以收工了' : progress > 0 ? '节奏正好，把今天走完' : '把今天的公式，变成会用的工具'}
            </div>
            <div className="hero-sub">
              {allDone
                ? '睡眠会继续巩固今天记过的公式。去「心态加油站」看一眼，或者做一道精讲、看一篇压轴规范解答，都不算加班。'
                : `今日建议 ${today.prefs.daily_minutes} 分钟：先清到期复习，再记 ${target.target} 张图景公式卡，然后精讲一题、练 6 道题。可以拆成两段完成，中间起身活动。`}
            </div>
            <div className="hero-pills">
              <span className="hero-pill"><MapPin size={13} /> {summary.stageLabel} · {summary.bookLabel}</span>
              <span className="hero-pill"><Clock3 size={13} /> 距中考 {summary.daysLeft} 天</span>
              <span className="hero-pill"><Flame size={13} /> 连续学习 {summary.streakDays} 天</span>
              <span className="hero-pill"><Trophy size={13} /> Lv.{summary.level} · {summary.xp} XP</span>
              <span className="hero-pill"><Brain size={13} /> 平均保持率 {Math.round(summary.avgRetention * 100)}%</span>
            </div>
            <div className="hero-struct">
              本学段结构：{summary.structureText} · 知识点通关 {summary.syllabusPassed}/{summary.syllabusTotal} · 公式清单已掌握 {summary.poemsMastered}/{summary.poemsTotal}
            </div>
            <div className="hero-cta">
              <button className="btn btn-light btn-lg" onClick={() => nav(nextRing.href)}>
                {nextRing.done >= nextRing.total && nextRing.total > 0 ? '继续巩固' : nextRing.cta} <ArrowRight size={17} />
              </button>
              <button className="btn btn-outline-light" onClick={() => nav('/recite')}>
                <Library size={15} /> 公式馆
              </button>
              <button className="btn btn-outline-light" onClick={() => nav('/reading')}>
                <BookOpen size={15} /> 每日精讲
              </button>
            </div>
          </div>
          <div className="hero-ring">
            <Ring value={progress / 100} size={142} stroke={11} color="#e2b45a" track="rgba(255,255,255,.14)">
              <div>
                <div className="ring-num">{progress}%</div>
                <div className="ring-cap">今日闭环</div>
              </div>
            </Ring>
          </div>
        </div>
      </div>

      <div className="stat-strip">
        <div className="stat-card">
          <div className="stat-label"><Library size={13} /> 已掌握公式卡</div>
          <div className="stat-value">{summary.mastered}<small>/ {summary.reciteTotal} 张</small></div>
          <div className="stat-foot">稳定性 ≥ 14 天且复习 ≥ 3 次</div>
        </div>
        <div className="stat-card">
          <div className="stat-label"><Brain size={13} /> 平均记忆保持率</div>
          <div className="stat-value">{Math.round(summary.avgRetention * 100)}<small>%</small></div>
          <div className="mt-1"><MiniBar value={summary.avgRetention} height={6} color="var(--violet)" /></div>
          <div className="stat-foot">按当前遗忘曲线实时估算</div>
        </div>
        <div className="stat-card">
          <div className="stat-label"><RotateCcw size={13} /> 今日到期</div>
          <div className="stat-value">{summary.due}<small>张</small></div>
          <div className="stat-foot">已复习 {today.daily.rec_review || 0} 次 · 新记 {today.daily.rec_new || 0} 张</div>
        </div>
        <div className="stat-card">
          <div className="stat-label"><Target size={13} /> 预估分</div>
          <div className="stat-value">{summary.estimated || '—'}<small>/ 120</small></div>
          <div className="stat-foot">{summary.scoreLabel}</div>
        </div>
      </div>

      <div className="quick-actions mt-4">
        <button className="quick-action-card" onClick={() => nav('/study?mode=mixed')}>
          <span className="qa-icon" style={{ background: '#fbeae5', color: '#a32c20' }}><Sparkles size={19} /></span>
          <span><span className="qa-title">开始记公式</span><span className="qa-sub">到期 + 新公式 · 图景公式卡</span></span>
        </button>
        <button className="quick-action-card" onClick={() => nav('/reading')}>
          <span className="qa-icon" style={{ background: '#e8f0f8', color: '#355f8f' }}><BookOpen size={19} /></span>
          <span><span className="qa-title">每日精讲</span><span className="qa-sub">一道例题 · 思路点拨 · 变式检测</span></span>
        </button>
        <button className="quick-action-card" onClick={() => nav('/playbook')}>
          <span className="qa-icon" style={{ background: '#eaecfa', color: '#4659a8' }}><Compass size={19} /></span>
          <span><span className="qa-title">题型攻略</span><span className="qa-sub">17 个专题 · 解题模板与口诀</span></span>
        </button>
        <button className="quick-action-card" onClick={() => nav('/practice/set-daily')}>
          <span className="qa-icon" style={{ background: '#fbf0d9', color: '#8a5c14' }}><ClipboardCheck size={19} /></span>
          <span><span className="qa-title">每日一练</span><span className="qa-sub">当前册次 6 题 · 即时解析与模板</span></span>
        </button>
      </div>

      <div className="mini-link-row">
        <button className="mini-link" onClick={() => nav('/method')}>
          <Sparkles size={18} color="var(--amber)" />
          <span><b>学习方法 · 9 个可照做的动作</b><span>限时计算 / 读题三圈 / 错题三问 / 分类清单</span></span>
        </button>
        <button className="mini-link" onClick={() => nav('/focus')}>
          <FocusPet stageIndex={today.focus?.pet?.stageIndex ?? 0} size={30} mood="idle" />
          <span><b>专注自习室 · 番茄钟 {today.focus?.todayMinutes || 0} 分钟</b><span>25 分钟一段，小π陪你攒经验</span></span>
        </button>
        <button className="mini-link" onClick={() => nav('/mind')}>
          <Brain size={18} color="var(--violet)" />
          <span><b>心态加油站 · 先稳住再提分</b><span>8 张情绪卡 · 考前紧张 / 考砸 / 不想学</span></span>
        </button>
      </div>

      <div className="two-col today-main mt-4">
        <div>
          <div className="card-title" style={{ marginBottom: 10 }}>今日四环 <span className="small muted" style={{ fontWeight: 400 }}>· 先复习，再记公式，然后精讲与练习</span></div>
          <div className="task-list">
            {rings.map((r: any) => {
              const Icon = RING_ICONS[r.kind] || BookOpen;
              const done = r.total > 0 && r.done >= r.total;
              const skipped = r.total === 0;
              const href = skipped ? '/memory' : r.href;
              return (
                <div key={r.kind} className={`task-card ${done || skipped ? 'done' : ''}`} onClick={() => nav(href)}>
                  <div className={`task-icon ${r.kind}`}><Icon size={20} /></div>
                  <div className="task-body">
                    <div className="task-title">
                      {r.title}
                      {done && <span className="badge badge-green"><CheckCircle2 size={12} /> 已完成</span>}
                      {skipped && <span className="badge">暂无到期</span>}
                    </div>
                    <div className="task-sub">{skipped ? '没有到期条目，去记忆实验室看看未来负载' : r.subtitle}</div>
                  </div>
                  <div className="task-right">
                    <div className="task-progress">
                      <MiniBar value={r.total ? Math.min(1, r.done / r.total) : 0} color={done ? 'var(--green)' : r.kind === 'review' ? 'var(--amber)' : 'var(--coral)'} />
                      <div className="task-min">{skipped ? '自由巩固' : `${Math.min(r.done, r.total)}/${r.total} · 约 ${r.minutes} 分钟`}</div>
                    </div>
                    <ChevronRight size={18} color="var(--muted)" />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="card mt-4">
            <div className="row between wrap">
              <div>
                <div className="card-title"><Brain size={17} /> 未来 7 天复习负载</div>
                <div className="card-sub">今天复习越及时，后面几天的负载越平缓</div>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => nav('/memory')}>查看曲线 <ArrowUpRight size={14} /></button>
            </div>
            {forecast.every((d: any) => d.due === 0) ? (
              <div className="forecast-empty">
                <div className="forecast-empty-icon"><Brain size={22} /></div>
                <div className="strong">未来 7 天暂时没有到期条目</div>
                <div className="small muted">学完今天的新公式后，系统会按遗忘曲线把复习均匀排到后面几天，这里就会长出柱状图。</div>
                <button className="btn btn-soft btn-sm" onClick={() => nav('/study?mode=new')}>去学新公式 <ArrowRight size={13} /></button>
              </div>
            ) : (
              <div className="week-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 12, right: 4, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee7da" />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11.5, fill: '#7b8794' }} />
                    <Tooltip cursor={{ fill: 'rgba(42,111,151,.05)' }} contentStyle={{ borderRadius: 12, border: '1px solid #e7e2d5', fontSize: 12 }} formatter={(v: any) => [`${v} 张到期`, '复习量']} />
                    <Bar dataKey="due" radius={[7, 7, 0, 0]} maxBarSize={30}>
                      {chartData.map((d: any, i: number) => <Cell key={i} fill={d.due >= maxDue && maxDue > 1 ? '#2a6f97' : d.fill} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
            <div className="row mt-2 small muted" style={{ gap: 16, flexWrap: 'wrap' }}>
              <span>今日新记目标 {target.target} 张公式卡（{target.reason}）</span>
            </div>
          </div>

          <div className="mini-link-row">
            <button className="mini-link" onClick={() => nav('/syllabus')}>
              <Target size={18} color="var(--teal)" />
              <span><b>知识点地图 · 通关 {summary.syllabusPassed}/{summary.syllabusTotal}</b><span>按教材章节 · 人话解读 + 掌握度</span></span>
            </button>
            <button className="mini-link" onClick={() => nav(`/playbook/${todayPlaybook.id}`)}>
              <Compass size={18} color="var(--violet)" />
              <span><b>今日题型 · {todayPlaybook.title}</b><span>{todayPlaybook.badge} · {todayPlaybook.section}</span></span>
            </button>
            <button className="mini-link" onClick={() => nav(`/essay/${todaySample.id}`)}>
              <Feather size={18} color="var(--coral-dark)" />
              <span><b>今日规范解答 · {todaySample.title}</b><span>{todaySample.promptLabel}</span></span>
            </button>
          </div>
        </div>

        <div className="grid" style={{ gap: 16 }}>
          <div className="card today-word-card">
            <div className="row between" style={{ marginBottom: 10 }}>
              <div>
                <div className="card-title">今日一公式</div>
                <div className="card-sub">{todayItem.progress ? '从你最需要巩固的条目里选出' : '第一张图景公式卡'}</div>

              </div>
              <span className="badge badge-coral">{KIND_NAME[todayItem.kind] || '公式卡'}</span>
            </div>
            <div className="today-art" onClick={() => nav(`/recite/${todayItem.id}`)}>
              <ReciteArt scene={todayItem.scene} palette={todayItem.palette} caption={todayItem.caption} glyph={glyph} />
            </div>
            <div className="row between" style={{ marginTop: 12, alignItems: 'flex-end', gap: 10 }}>
              <div className="grow">
                <div className="today-item-line"><span className="today-item-front">{todayItem.front}</span></div>
                <div className="today-item-core">{todayItem.core}</div>
              </div>
              <button className="btn btn-primary btn-sm" onClick={() => nav('/study?mode=mixed')}>去记公式 <ArrowRight size={14} /></button>
            </div>
            {todayItem.hooks?.rhyme && (
              <div className="today-word-hook mt-2"><span className="badge badge-violet">口诀</span>{todayItem.hooks.rhyme}</div>
            )}
          </div>

          <div className="card">
            <div className="row between">
              <div className="card-title">最该马上复习</div>
              <button className="link-btn" onClick={() => nav('/memory')}>全部 <ArrowRight size={13} /></button>
            </div>
            {dueList.length === 0 ? (
              <div className="small muted mt-2">现在没有到期条目。学完新内容后，系统会按遗忘曲线把它们送回来。</div>
            ) : (
              <div className="mt-1">
                {dueList.map((w: any) => (
                  <div key={w.id} className="weak-item" onClick={() => nav(`/recite/${w.id}`)}>
                    <div className="grow">
                      <div className="row" style={{ gap: 7 }}><span className="strong" style={{ fontSize: 14.5 }}>{w.title}</span><span className="small muted">{w.core}</span></div>
                      <div className="tiny muted" style={{ marginTop: 1 }}>稳定性 {w.progress.stability} 天 · 当前保持率 {Math.round(w.progress.retrievability * 100)}%</div>
                    </div>
                    <div style={{ width: 44, flex: 'none' }}><MiniBar value={w.progress.retrievability} height={6} color={w.progress.retrievability < 0.75 ? 'var(--red)' : 'var(--amber)'} /></div>
                    <ChevronRight size={16} color="var(--muted)" style={{ flex: 'none' }} />
                  </div>
                ))}
                <button className="btn btn-soft btn-block mt-2" onClick={() => nav('/study?mode=review')}><RotateCcw size={15} /> 立即复习 {summary.due} 条</button>
              </div>
            )}
          </div>

          <div className="card card-dark">
            <div className="row between">
              <div className="card-title" style={{ color: '#fff8ec' }}><Zap size={16} color="#e2b45a" /> 今日学习节律</div>
              <span className="badge badge-ink" style={{ background: 'rgba(255,255,255,.14)' }}>{summary.streakDays} 天连续</span>
            </div>
            <div className="daily-mini">
              <div><b>{today.daily.rec_new || 0}</b><span>新记</span></div>
              <div><b>{today.daily.rec_review || 0}</b><span>复习</span></div>
              <div><b>{today.daily.readings || 0}</b><span>精讲</span></div>
              <div><b>{today.daily.practice || 0}</b><span>练习</span></div>
              <div><b>{today.daily.xp || 0}</b><span>XP</span></div>
            </div>
            <div className="small" style={{ color: 'rgba(255,248,236,.68)', marginTop: 10 }}>每天出现 20 分钟，比周末补 3 小时更有效：间隔重复靠的是“回来的次数”。</div>
          </div>
        </div>
      </div>

      <div className="card mt-4" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
        <div className="row" style={{ gap: 12 }}>
          <div className="qa-icon" style={{ background: '#fbeae5', color: '#a32c20', width: 42, height: 42, borderRadius: 13, display: 'grid', placeItems: 'center' }}><BookOpen size={19} /></div>
          <div>
            <div className="strong">今日推荐精讲 · {todayReading.title}</div>
            <div className="small muted">{todayReading.author} · {todayReading.category} · {todayReading.subtitle}</div>
          </div>
        </div>
        <button className="btn btn-soft btn-sm" onClick={() => nav(`/reading/${todayReading.id}`)}>去精讲这一题 <ArrowRight size={14} /></button>
      </div>
    </div>
  );
}
