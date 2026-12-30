import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarCheck, RefreshCw, CheckCircle2, Circle, RotateCcw, Sparkles, BookOpen, ClipboardCheck, ArrowRight, Clock3, Flame, Target } from 'lucide-react';
import { apiGet, apiPost, apiPut, refreshShell } from '../api';
import { Loading, PageHead, useToast, Badge } from '../components/ui';

const KIND_ICON: Record<string, any> = { review: RotateCcw, new: Sparkles, reading: BookOpen, practice: ClipboardCheck };

export default function PlanPage() {
  const nav = useNavigate();
  const toast = useToast();
  const [plan, setPlan] = useState<any>(null);
  const [dayIdx, setDayIdx] = useState(0);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => { apiGet('/api/plan').then(setPlan).catch((e) => setErr(e.message)); }, []);
  useEffect(() => { load(); }, [load]);

  const toggle = async (task: any) => {
    try {
      await apiPut(`/api/plan/tasks/${task.id}`, { done: !task.done });
      load(); refreshShell();
    } catch (e: any) { toast(e.message || '操作失败'); }
  };
  const regenerate = async () => {
    setBusy(true);
    try { setPlan(await apiPost('/api/plan/regenerate')); setDayIdx(0); toast('已按最新学情重新安排 7 天计划', 'success'); refreshShell(); }
    catch (e: any) { toast(e.message || '生成失败'); }
    setBusy(false);
  };

  if (err) return <div className="card">加载失败：{err}</div>;
  if (!plan) return <div className="card"><Loading text="正在按学情安排 7 天学习计划…" /></div>;

  const day = plan.days[dayIdx] || plan.days[0];
  const s = plan.summary;

  return (
    <div>
      <PageHead
        title="学习计划"
        sub="计划不是固定课表：系统按当前到期量、近 7 天正确率、每日可用时长与当前册次自动生成并动态调节。今天先清到期，再记新公式，最后精讲与练题。"
        actions={<button className="btn btn-ghost btn-sm" disabled={busy} onClick={regenerate}><RefreshCw size={15} className={busy ? 'spin' : ''} /> 按最新学情重新生成</button>}
      />

      <div className="card">
        <div className="row between wrap" style={{ marginBottom: 12 }}>
          <div>
            <div className="card-title"><CalendarCheck size={17} /> 未来 7 天</div>
            <div className="card-sub">点击日期查看当天任务；勾选后可随时改回</div>
          </div>
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            <Badge tone="green">今日完成 {s.todayDone}/{s.todayTotal}</Badge>
            <Badge tone="violet">本周 {s.weekDone}/{s.weekTotal}</Badge>
            <Badge tone="amber">今日剩余约 {Math.max(0, s.remainingMinutes)} 分钟</Badge>
            {s.overdue > 0 && <Badge tone="red">近 7 天有 {s.overdue} 项未完成</Badge>}
          </div>
        </div>
        <div className="plan-week">
          {plan.days.map((d: any, i: number) => (
            <button key={d.date} className={`plan-day ${i === dayIdx ? 'active' : ''} ${d.isToday ? 'today' : ''}`} onClick={() => setDayIdx(i)}>
              <span className="pd-week">{d.isToday ? '今天' : `周${d.week}`}</span>
              <span className="pd-date">{d.dayNum}</span>
              <span className="pd-count">{d.tasks.length} 项 · {d.done} 完成</span>
              <span className="pd-dots">{d.tasks.map((t: any, j: number) => <i key={j} className={`pd-dot ${t.done ? 'done' : 'todo'}`} />)}</span>
              <span className="pd-min">约 {d.minutes} 分钟</span>
            </button>
          ))}
        </div>
      </div>

      <div className="two-col mt-4">
        <div className="card">
          <div className="row between wrap">
            <div>
              <div className="card-title">{day.isToday ? '今天的任务' : `${day.month} 月 ${day.dayNum} 日 · 周${day.week}`}</div>
              <div className="card-sub">{day.done}/{day.tasks.length} 已完成 · 预计 {day.minutes} 分钟</div>
            </div>
            <button className="btn btn-soft btn-sm" onClick={() => nav('/study?mode=mixed')}>直接开始 <ArrowRight size={14} /></button>
          </div>
          <div className="plan-list">
            {day.tasks.map((t: any) => {
              const Icon = KIND_ICON[t.kind] || CalendarCheck;
              return (
                <div key={t.id} className={`plan-task ${t.done ? 'done' : ''}`}>
                  <button className="plan-check" onClick={() => toggle(t)} title={t.done ? '标记为未完成' : '标记为已完成'}>
                    {t.done ? <CheckCircle2 size={22} color="var(--green)" /> : <Circle size={22} color="var(--line-strong)" />}
                  </button>
                  <div className={`plan-task-icon kind-${t.kind}`}><Icon size={17} /></div>
                  <div className="grow">
                    <div className="plan-task-title"><span className={t.done ? 'plan-done-text' : ''}>{t.title}</span>{t.target_count > 0 && <Badge>目标 {t.target_count}</Badge>}</div>
                    <div className="plan-task-note">{t.subtitle}</div>
                  </div>
                  <div className="plan-task-actions">
                    <span className="small muted" style={{ whiteSpace: 'nowrap' }}><Clock3 size={12} style={{ verticalAlign: -1 }} /> {t.minutes}′</span>
                    <button className="btn btn-primary btn-sm" onClick={() => nav(t.href || '/')}>{t.done ? '再看' : '去做'}</button>
                  </div>
                </div>
              );
            })}
            {day.tasks.length === 0 && <div className="small muted">这一天还没有安排任务，点击“重新生成”试试。</div>}
          </div>
        </div>

        <div className="grid" style={{ gap: 16 }}>
          <div className="card card-dark">
            <div className="card-title" style={{ color: '#fff8ec' }}><Sparkles size={16} color="#e2b45a" /> 这份计划是怎么排的</div>
            <div className="plan-why">
              <div><b>先清到期</b><span>保持率低于 90% 的公式卡优先复习：此时复习最省时间，且能让后续几天的负载变平。</span></div>
              <div><b>新记限额</b><span>每日新公式目标由“到期量 × 近 7 天正确率 × 每日时长”动态调节：到期多就少加新，状态好就多加一点。</span></div>
              <div><b>输入与输出</b><span>每天固定一道每日精讲 + 一组练习：精讲管“会方法”，练题管“算得对”，两项都完成才算闭环。</span></div>
              <div><b>可调整</b><span>在「设置」里修改每日时长、每日新记公式卡数量与目标分数后，计划会重新生成。</span></div>
            </div>
          </div>
          <div className="card">
            <div className="card-title"><Flame size={17} /> 本周节奏</div>
            <div className="plan-rhythm mt-2">
              <div><i style={{ background: 'var(--amber)' }} /><span>复习</span><b>每天优先，约 4–10 分钟</b></div>
              <div><i style={{ background: 'var(--coral)' }} /><span>新记</span><b>约 12–20 分钟，看画面 + 评分</b></div>
              <div><i style={{ background: 'var(--blue)' }} /><span>精讲</span><b>约 7–10 分钟，先自己做再做变式</b></div>
              <div><i style={{ background: 'var(--teal)' }} /><span>练题</span><b>约 10 分钟，做完即看解析与模板</b></div>
            </div>
            <div className="small muted mt-3"><Target size={12} style={{ verticalAlign: -1 }} /> 目标分数与每日时长可在「设置」中修改。</div>
          </div>
        </div>
      </div>
    </div>
  );
}
