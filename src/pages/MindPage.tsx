import { useEffect, useState } from 'react';
import { HeartHandshake, ChevronDown, ChevronUp, Quote, MessageCircleQuestion } from 'lucide-react';
import { apiGet } from '../api';
import { PageHead, Loading, Badge } from '../components/ui';
import { useAuth } from '../auth';

interface Card { id: string; title: string; scene: string; think: string; do: string[]; note: string }
interface MindData { cards: Card[]; talks: { q: string; a: string }[]; quotes: string[]; stage?: { label: string; mind: string } }

export default function MindPage() {
  const { stageLabel } = useAuth();
  const [data, setData] = useState<MindData | null>(null);
  const [open, setOpen] = useState<string>('');
  const [openTalk, setOpenTalk] = useState<string>('');

  useEffect(() => { apiGet<MindData>('/api/mindset').then(setData).catch(() => setData(null)); }, []);
  if (!data) return <div className="card"><Loading text="正在准备心态卡片…" /></div>;

  const day = new Date().getDate();
  const quote = data.quotes.length ? data.quotes[day % data.quotes.length] : '';

  return (
    <div>
      <PageHead
        title="心态加油站"
        sub="情绪不是学习的敌人，压着情绪才是。这里不讲大道理，只给你能立刻做的小动作——先让心稳下来，再谈分数。"
        actions={<Badge tone="violet">{stageLabel} 阶段</Badge>}
      />

      <div className="card" style={{ marginBottom: 16, background: 'linear-gradient(135deg, rgba(255,91,54,.08), rgba(91,79,224,.08))' }}>
        <div className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
          <Quote size={20} style={{ color: 'var(--coral)', flex: 'none', marginTop: 3 }} />
          <div>
            <div style={{ fontFamily: 'var(--serif)', fontSize: 19, fontWeight: 700, lineHeight: 1.6 }}>{quote}</div>
            {data.stage?.mind && <div className="small muted mt-1">{data.stage.mind}</div>}
          </div>
        </div>
      </div>

      <div className="grid" style={{ gap: 12 }}>
        {data.cards.map((c) => (
          <div className="card" key={c.id}>
            <div className="row between wrap" style={{ gap: 8 }}>
              <div className="card-title"><HeartHandshake size={16} /> {c.title}</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setOpen(open === c.id ? '' : c.id)}>
                {open === c.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />} {open === c.id ? '收起' : '怎么做'}
              </button>
            </div>
            <div className="small muted" style={{ marginTop: 2 }}>场景：{c.scene}</div>
            {open === c.id && (
              <div style={{ marginTop: 10 }}>
                <div className="card-soft card" style={{ padding: '12px 14px' }}>
                  <div className="small strong">换个想法</div>
                  <div style={{ fontSize: 13.8, lineHeight: 1.8, marginTop: 3 }}>{c.think}</div>
                </div>
                <div className="strong mt-2" style={{ fontSize: 13 }}>现在就能做的三件事</div>
                <ol className="md-ol">{c.do.map((d, i) => <li key={i}>{d}</li>)}</ol>
                <div className="small" style={{ color: 'var(--coral-dark)', marginTop: 6 }}>记住这句：{c.note}</div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-title"><MessageCircleQuestion size={16} /> 常被问到的困惑</div>
        <div className="card-sub">这些问题，几乎每个初中生都问过。答案不保证立刻有用，但至少你不是一个人在想。</div>
        <div className="mt-2">
          {data.talks.map((t) => (
            <div key={t.q} style={{ borderTop: '1px dashed var(--line-strong)', padding: '10px 0' }}>
              <button className="btn btn-ghost btn-sm" style={{ padding: 0, height: 'auto', fontWeight: 700 }} onClick={() => setOpenTalk(openTalk === t.q ? '' : t.q)}>
                {openTalk === t.q ? <ChevronUp size={14} /> : <ChevronDown size={14} />} {t.q}
              </button>
              {openTalk === t.q && <div style={{ fontSize: 13.8, lineHeight: 1.85, marginTop: 6, color: 'var(--ink-2)' }}>{t.a}</div>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
