import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Clock3, ListChecks, ArrowRight, Sparkles, Eye, PenLine, MessageSquareQuote } from 'lucide-react';
import { apiGet } from '../api';
import { Loading, PageHead, Badge } from '../components/ui';

const CATS = ['全部', '数与式', '方程与不等式', '函数', '图形与几何', '统计与概率', '综合与实践'];
const METHODS = [
  { icon: Eye, title: '先看题目', desc: '圈出条件与所求，明确这道题考什么' },
  { icon: BookOpen, title: '自己先做', desc: '盖住解答，动笔写关键步骤，标记卡住的地方' },
  { icon: MessageSquareQuote, title: '对照精讲', desc: '看思路点拨与分步解答，弄懂每一步为什么' },
  { icon: ListChecks, title: '变式检测', desc: '3 道变式选择题 + 追问，检验是否真会迁移' },
];

function Cover({ r, big = false }: { r: any; big?: boolean }) {
  const pal = r.palette || ['#0d1326', '#c53d2f', '#e2b45a'];
  return (
    <div className={`reading-cover ${big ? 'big' : ''}`} style={{ background: `linear-gradient(150deg, ${pal[0]}, #05080f)` }}>
      <div className="rc-orb" style={{ background: `radial-gradient(circle at 35% 35%, ${pal[1]}, transparent 70%)` }} />
      <div className="rc-ring" style={{ borderColor: pal[2] }} />
      <div className="rc-line" style={{ background: pal[1] }} />
      <div className="rc-glyph" style={{ color: pal[2] }}>{String(r.title || '数').slice(0, 1)}</div>
    </div>
  );
}

export default function ReadingListPage() {
  const nav = useNavigate();
  const [data, setData] = useState<any>(null);
  const [cat, setCat] = useState('全部');
  const [err, setErr] = useState('');
  useEffect(() => { apiGet('/api/readings').then(setData).catch((e) => setErr(e.message)); }, []);

  if (err) return <div className="card">加载失败：{err}</div>;
  if (!data) return <div className="card"><Loading text="正在整理今日精讲…" /></div>;
  const list = (data.readings || []).filter((r: any) => cat === '全部' || r.category === cat);
  const unread = list.find((r: any) => r.attempts === 0) || list[0];

  return (
    <div>
      <PageHead title="每日精讲" sub="按教材章节精选一道典型例题：题目、思路点拨、关键步骤、方法总结与 3 道变式检测。先自己动笔，再看解答——一题做透，胜过十题浅尝。" />

      <div className="reading-method">
        {METHODS.map((m, i) => (
          <div key={m.title} className="reading-method-item">
            <div className="rm-icon"><m.icon size={17} /></div>
            <div><div className="rm-title"><span>0{i + 1}</span>{m.title}</div><div className="rm-desc">{m.desc}</div></div>
          </div>
        ))}
      </div>

      {unread && (
        <div className="reading-rec mt-4" style={{ cursor: 'pointer' }} onClick={() => nav(`/reading/${unread.id}`)}>
          <div className="reading-rec-cover"><Cover r={unread} big /></div>
          <div className="reading-rec-body">
            <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
              <Badge tone="coral">今日推荐</Badge>
              <Badge tone="violet">{unread.category}</Badge>
              {(unread.tags || []).slice(0, 2).map((t: string) => <span key={t} className="chip">{t}</span>)}
            </div>
            <div className="reading-rec-title">{unread.title}</div>
            <div className="reading-rec-zh">{unread.author} · {unread.subtitle}</div>
            <div className="reading-rec-lead">{unread.lead}</div>
            <div className="reading-rec-meta">
              <span><Clock3 size={13} /> 约 {unread.minutes} 分钟</span>
              <span><ListChecks size={13} /> {unread.quizCount} 道检测题</span>
              {unread.best !== null && <span>最好成绩 {unread.best}%</span>}
            </div>
            <div className="row mt-3" style={{ gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-light btn-sm" onClick={(e) => { e.stopPropagation(); nav(`/reading/${unread.id}`); }}>开始精讲 <ArrowRight size={14} /></button>
              {unread.attempts > 0 && <span className="tiny" style={{ color: 'rgba(248,244,236,.6)', alignSelf: 'center' }}>已做 {unread.attempts} 次</span>}
            </div>
          </div>
        </div>
      )}

      <div className="row between wrap mt-4" style={{ gap: 10 }}>
        <div className="chip-row">
          {CATS.map((c) => (
            <button key={c} className={`chip chip-btn ${cat === c ? 'chip-active' : ''}`} onClick={() => setCat(c)}>{c}</button>
          ))}
        </div>
        <span className="small muted"><Sparkles size={13} style={{ verticalAlign: -2 }} /> 已解锁 {data.total} 题 · 已做 {data.readings.filter((r: any) => r.attempts > 0).length} 题（只显示当前册次及以前学过的内容）</span>
      </div>

      <div className="reading-grid mt-3">
        {list.map((r: any) => (
          <button key={r.id} className="reading-card" onClick={() => nav(`/reading/${r.id}`)}>
            <div className="reading-card-cover"><Cover r={r} /></div>
            <div className="reading-card-body">
              <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                <Badge tone="violet">{r.category}</Badge>
                {(r.tags || []).slice(0, 1).map((t: string) => <Badge key={t}>{t}</Badge>)}
                {r.attempts === 0 ? <Badge tone="amber">未做</Badge> : <Badge tone="green">已做 {r.best}%</Badge>}
              </div>
              <div className="reading-card-title">{r.title}</div>
              <div className="reading-card-zh">{r.author} · {r.subtitle}</div>
              <div className="reading-card-sub">{r.lead}</div>
              <div className="reading-card-meta">
                <span><Clock3 size={12} /> {r.minutes} 分钟</span>
                <span><ListChecks size={12} /> {r.quizCount} 题</span>
                {r.attempts > 0 && <span><PenLine size={12} /> 已做 {r.attempts} 次</span>}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
