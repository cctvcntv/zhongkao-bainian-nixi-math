import { useEffect, useState } from 'react';
import { Lightbulb, Clock3, ListChecks, Brain, AlertTriangle } from 'lucide-react';
import { apiGet } from '../api';
import { PageHead, Loading, Badge } from '../components/ui';
import { useAuth } from '../auth';

interface Principle { title: string; desc: string; why: string; how: string[] }
interface Method { id: string; name: string; tag: string; stage: string; minutes: number; why: string; steps: string[]; example: string; tip: string }
interface MethodsData {
  principles: Principle[]; methods: Method[]; weekly: { day: string; task: string; minutes: number }[];
  stagePlans: Record<string, { title: string; minutes: number; focus: string[]; avoid: string[] }>;
}

export default function MethodPage() {
  const { stage, stageLabel } = useAuth();
  const [data, setData] = useState<MethodsData | null>(null);
  const [tab, setTab] = useState<'principle' | 'method' | 'weekly'>('principle');
  const [open, setOpen] = useState<string>('');

  useEffect(() => { apiGet<MethodsData>('/api/methods').then(setData).catch(() => setData(null)); }, []);
  if (!data) return <div className="card"><Loading text="正在读取学习方法…" /></div>;
  const plan = data.stagePlans[stage] || data.stagePlans.g3;

  return (
    <div>
      <PageHead
        title="学习方法"
        sub="这些方法来自认知心理学与一线教学经验：先保证「方法对」，再谈「学多久」。初中生注意力有限，短时多次、即时反馈、具体例子，比硬撑更有效。"
        actions={<Badge tone="coral">{stageLabel} · 建议每天 {plan.minutes} 分钟</Badge>}
      />

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="row between wrap" style={{ gap: 10 }}>
          <div className="card-title"><Brain size={17} /> {plan.title}</div>
          <Badge tone="violet">当前学段方案</Badge>
        </div>
        <div className="two-col" style={{ gap: 16, marginTop: 10 }}>
          <div>
            <div className="strong" style={{ fontSize: 13.5, marginBottom: 6 }}>这个阶段只做这几件事</div>
            <ul className="md-ul">{plan.focus.map((f) => <li key={f}>{f}</li>)}</ul>
          </div>
          <div>
            <div className="strong" style={{ fontSize: 13.5, marginBottom: 6, color: 'var(--coral-dark)' }}>
              <AlertTriangle size={13} style={{ verticalAlign: -2 }} /> 这个阶段别做
            </div>
            <ul className="md-ul">{plan.avoid.map((a) => <li key={a}>{a}</li>)}</ul>
          </div>
        </div>
      </div>

      <div className="chip-tabs">
        <button className={`chip-tab ${tab === 'principle' ? 'active' : ''}`} onClick={() => setTab('principle')}>学习原理</button>
        <button className={`chip-tab ${tab === 'method' ? 'active' : ''}`} onClick={() => setTab('method')}>方法库（{data.methods.length}）</button>
        <button className={`chip-tab ${tab === 'weekly' ? 'active' : ''}`} onClick={() => setTab('weekly')}>每周节奏</button>
      </div>

      {tab === 'principle' && (
        <div className="grid" style={{ gap: 12 }}>
          {data.principles.map((p, i) => (
            <div className="card" key={p.title}>
              <div className="row between wrap" style={{ gap: 8 }}>
                <div className="card-title"><Lightbulb size={16} /> {i + 1}. {p.title}</div>
              </div>
              <div style={{ fontSize: 14, lineHeight: 1.8, marginTop: 4 }}>{p.desc}</div>
              <div className="small muted" style={{ marginTop: 6 }}>为什么：{p.why}</div>
              <div className="chip-row" style={{ marginTop: 9 }}>
                {p.how.map((h) => <span className="chip" key={h}>✓ {h}</span>)}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'method' && (
        <div className="grid" style={{ gap: 12 }}>
          {data.methods.map((m) => (
            <div className="card" key={m.id}>
              <div className="row between wrap" style={{ gap: 8 }}>
                <div className="card-title">{m.name} <span className="small muted">· {m.tag}</span></div>
                <div className="row" style={{ gap: 6 }}>
                  <Badge tone="blue"><Clock3 size={11} /> {m.minutes} 分钟</Badge>
                  <button className="btn btn-ghost btn-sm" onClick={() => setOpen(open === m.id ? '' : m.id)}>{open === m.id ? '收起' : '怎么做'}</button>
                </div>
              </div>
              <div className="small muted" style={{ marginTop: 4 }}>{m.why}</div>
              {open === m.id && (
                <div style={{ marginTop: 10 }}>
                  <div className="strong" style={{ fontSize: 13 }}><ListChecks size={13} style={{ verticalAlign: -2 }} /> 步骤</div>
                  <ol className="md-ol">{m.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
                  <div className="card-soft card" style={{ marginTop: 8 }}>
                    <div className="small"><b>例子：</b>{m.example}</div>
                    <div className="small muted" style={{ marginTop: 4 }}><b>小提醒：</b>{m.tip}</div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'weekly' && (
        <div className="card">
          <div className="card-title"><Clock3 size={16} /> 一周节奏（按当前学段每天 {plan.minutes} 分钟设计）</div>
          <div className="card-sub">不用每天都满负荷：周三、周六稍重，周日只做复盘。坚持比强度重要。</div>
          <div className="mt-2">
            {data.weekly.map((w) => (
              <div className="st-row" key={w.day}>
                <div><div className="st-row-title">{w.day}</div><div className="st-row-sub">{w.task}</div></div>
                <Badge tone="amber">{w.minutes} 分钟</Badge>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
