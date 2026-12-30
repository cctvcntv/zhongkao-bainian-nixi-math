import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend, BarChart, Bar, Cell } from 'recharts';
import { Brain, Clock3, Activity, TrendingDown, CalendarClock, Info, ArrowRight, Target } from 'lucide-react';
import { apiGet } from '../api';
import { Loading, PageHead, Bar as MiniBar, Badge } from '../components/ui';

const KIND_LABEL: Record<string, string> = { gongshi: '公式', gainian: '概念', jielun: '结论', moxing: '模型', yicuo: '易错', sixiang: '思想', fangfa: '方法', yingyong: '应用', jisuan: '速算', shihua: '史话' };

export default function MemoryPage() {
  const nav = useNavigate();
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState('');
  useEffect(() => { apiGet('/api/memory').then(setData).catch((e) => setErr(e.message)); }, []);

  if (err) return <div className="card">加载失败：{err}</div>;
  if (!data) return <div className="card"><Loading text="正在计算遗忘曲线与记忆负荷…" /></div>;
  const { summary, curves, forecast, hours, items, algorithm } = data;
  const maxDue = Math.max(1, ...forecast.map((d: any) => d.due));
  const activeHours = hours.filter((h: any) => h.count > 0);

  return (
    <div>
      <PageHead
        title="记忆实验室"
        sub="看清“为什么会忘、什么时候复习最省时间”：每张公式卡、定理卡都独立记录稳定性 S、难度 D 与可提取性 R（保持率）。"
        actions={<button className="btn btn-primary btn-sm" onClick={() => nav('/study?mode=review')}>去复习到期公式卡 <ArrowRight size={14} /></button>}
      />

      <div className="stat-strip">
        <div className="stat-card">
          <div className="stat-label"><Brain size={13} /> 追踪公式卡</div>
          <div className="stat-value">{summary.tracked}<small>张</small></div>
          <div className="stat-foot">已掌握 {summary.mastered} · 复习中 {summary.review} · 学习中 {summary.learning}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label"><Activity size={13} /> 平均保持率</div>
          <div className="stat-value">{Math.round((summary.avgRetention || 0) * 100)}<small>%</small></div>
          <div className="mt-1"><MiniBar value={summary.avgRetention || 0} height={6} color="var(--violet)" /></div>
          <div className="stat-foot">低于 90% 即安排复习</div>
        </div>
        <div className="stat-card">
          <div className="stat-label"><TrendingDown size={13} /> 平均稳定性 / 难度</div>
          <div className="stat-value">{summary.avgStability}<small>天</small></div>
          <div className="stat-foot">平均难度 {summary.avgDifficulty} / 10 · 累计复习 {summary.totalReviews} 次</div>
        </div>
        <div className="stat-card">
          <div className="stat-label"><CalendarClock size={13} /> 今日到期</div>
          <div className="stat-value">{summary.dueNow}<small>张</small></div>
          <div className="stat-foot">遗忘过 {summary.lapses} 张</div>
        </div>
      </div>

      <div className="card mt-4">
        <div className="row between wrap">
          <div>
            <div className="card-title"><Brain size={17} /> 遗忘曲线对比 <span className="small muted" style={{ fontWeight: 400 }}>· 31 天视角</span></div>
            <div className="card-sub">指数曲线（艾宾浩斯）下降更快；幂律曲线（FSRS 风格）更贴近真实记忆；按时复习可把保持率重新拉满</div>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <Badge tone="violet">FSRS 幂律</Badge>
            <Badge tone="amber">艾宾浩斯指数</Badge>
            <Badge tone="green">按 90% 复习</Badge>
          </div>
        </div>
        <div className="memory-chart">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={curves} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee7da" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#7b8794' }} interval={4} tickLine={false} axisLine={false} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#7b8794' }} tickLine={false} axisLine={false} unit="%" />
              <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e7e2d5', fontSize: 12 }} formatter={(v: any) => [`${v}%`]} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="fsrs" name="FSRS 幂律（S=1.5）" stroke="#4659a8" strokeWidth={2.6} dot={false} />
              <Line type="monotone" dataKey="ebbinghaus" name="艾宾浩斯指数" stroke="#b47b1e" strokeWidth={2} strokeDasharray="5 4" dot={false} />
              <Line type="monotone" dataKey="reviewed" name="按 90% 保持率复习" stroke="#2f8a5f" strokeWidth={2.6} dot={false} />
              <Line type="monotone" dataKey="average" name="我的平均保持率" stroke="#c53d2f" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="curve-note">
          <Info size={15} />
          <span>为什么“想起来”时复习最划算？在保持率约 90% 时，记忆刚刚变得吃力，此时提取一次，稳定性 S 会成倍增长；等到忘光了再看，几乎等于重新学。系统据此为每一条内容单独计算下次到期时间。</span>
        </div>
      </div>

      <div className="two-col mt-4">
        <div className="card">
          <div className="card-title"><CalendarClock size={17} /> 未来 7 天复习负载</div>
          <div className="card-sub">今天复习越及时，后面几天的柱子越平缓</div>
          <div className="week-chart" style={{ height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={forecast} margin={{ top: 12, right: 4, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee7da" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11.5, fill: '#7b8794' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#7b8794' }} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: 'rgba(42,111,151,.05)' }} contentStyle={{ borderRadius: 12, border: '1px solid #e7e2d5', fontSize: 12 }} formatter={(v: any) => [`${v} 张到期`, '复习量']} />
                <Bar dataKey="due" radius={[7, 7, 0, 0]} maxBarSize={30}>
                  {forecast.map((d: any, i: number) => <Cell key={i} fill={d.due >= maxDue && maxDue > 1 ? '#c53d2f' : d.isToday ? '#4659a8' : '#c9b98f'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="small muted mt-2">今天到期 {summary.dueNow} 条；建议先清到期，再学新内容。</div>
        </div>

        <div className="card">
          <div className="card-title"><Clock3 size={17} /> 学习节律</div>
          <div className="card-sub">从真实学习记录里估计你更容易答对的时段</div>
          <div className="row mt-3" style={{ gap: 12, flexWrap: 'wrap' }}>
            <div className="stat-card" style={{ flex: 1, minWidth: 140 }}>
              <div className="stat-label"><Target size={13} /> 最佳时段</div>
              <div className="stat-value" style={{ fontSize: 22 }}>{summary.bestHour || '数据不足'}</div>
              <div className="stat-foot">记录越多越准确</div>
            </div>
            <div className="stat-card" style={{ flex: 1, minWidth: 140 }}>
              <div className="stat-label"><Activity size={13} /> 平均反应</div>
              <div className="stat-value" style={{ fontSize: 22 }}>{summary.avgResponseMs ? `${(summary.avgResponseMs / 1000).toFixed(1)} s` : '—'}</div>
              <div className="stat-foot">公式卡回忆用时</div>
            </div>
          </div>
          {activeHours.length === 0 ? (
            <div className="small muted mt-3">还没有足够的学习记录。连续记几天公式卡后，这里会出现按小时统计的活跃度。</div>
          ) : (
            <div className="week-chart mt-3" style={{ height: 150 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hours} margin={{ top: 8, right: 4, left: -28, bottom: 0 }}>
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#7b8794' }} interval={2} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#7b8794' }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e7e2d5', fontSize: 12 }} formatter={(v: any, n: any) => [n === 'count' ? `${v} 次` : `${v}%`, n === 'count' ? '学习次数' : '正确率']} />
                  <Bar dataKey="count" fill="#4659a8" radius={[4, 4, 0, 0]} maxBarSize={16} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="card card-dark algorithm-card mt-4">
        <div className="row between wrap">
          <div className="card-title" style={{ color: '#fff8ec' }}><Brain size={17} color="#e2b45a" /> 模型说明：{algorithm.name}</div>
          <div className="formula-chip">{algorithm.formula}</div>
        </div>
        <div className="algorithm-body">
          <div className="algorithm-text">{algorithm.description}</div>
          <div className="algorithm-grid">
            <div><b>目标保持率</b><span>{algorithm.retention}：到期即复习，最省时间</span></div>
            <div><b>衰减指数</b><span>{algorithm.decay}：幂律曲线，后期下降更缓</span></div>
            <div><b>难度 D</b><span>1–10；遗忘一次上升，秒答下降</span></div>
            <div><b>稳定性 S</b><span>天；回忆成功成倍增长，遗忘则回落</span></div>
          </div>
        </div>
      </div>

      <div className="card mt-4">
        <div className="row between wrap">
          <div>
            <div className="card-title">最需要关注的公式卡 <span className="small muted" style={{ fontWeight: 400 }}>· 按当前保持率从低到高</span></div>
            <div className="card-sub">保持率越低，越应该尽快复习；点击查看公式卡</div>
          </div>
          <button className="link-btn" onClick={() => nav('/study?mode=review')}>去复习 <ArrowRight size={13} /></button>
        </div>
        {items.length === 0 ? (
          <div className="small muted mt-3">还没有追踪任何公式卡。去公式馆或今日学习开始第一轮，系统就会为每张公式卡建立记忆档案。</div>
        ) : (
          <div className="mt-2">
            {items.slice(0, 12).map((w: any) => (
              <div key={w.id} className="weak-item" style={{ cursor: 'pointer' }} onClick={() => nav(`/recite/${w.id}`)}>
                <div className="grow">
                  <div className="row" style={{ gap: 7 }}><span className="strong" style={{ fontSize: 14 }}>{w.title}</span><Badge>{KIND_LABEL[w.kind] || '公式'}</Badge></div>
                  <div className="tiny muted" style={{ marginTop: 1 }}>稳定性 {w.progress.stability} 天 · 难度 {w.progress.difficulty} · 复习 {w.progress.reps} 次 · 遗忘 {w.lapses} 次</div>
                </div>
                <div style={{ width: 46, flex: 'none' }}><MiniBar value={w.progress.retrievability} height={6} color={w.progress.retrievability < 0.75 ? 'var(--red)' : 'var(--amber)'} /></div>
                <span className="small muted" style={{ width: 42, textAlign: 'right', flex: 'none' }}>{Math.round(w.progress.retrievability * 100)}%</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
