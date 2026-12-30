import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, Sparkles, Library, ArrowRight, ChevronLeft, ChevronRight, ScrollText, BookA, GitBranch, Landmark, Feather, Star, SpellCheck, PenTool, BookMarked } from 'lucide-react';
import { apiGet } from '../api';
import { Loading, Badge, PageHead, StateBadge } from '../components/ui';
import ReciteArt from '../components/ReciteArt';

const KIND_ICONS: Record<string, any> = { gongshi: ScrollText, gainian: BookA, jielun: GitBranch, moxing: Library, yicuo: Landmark, sixiang: Sparkles, fangfa: BookMarked, yingyong: SpellCheck, jisuan: PenTool, shihua: Feather };
const STATUS_TABS = [
  { id: 'all', label: '全部' }, { id: 'due', label: '待复习' }, { id: 'new', label: '未学' }, { id: 'learning', label: '学习中' }, { id: 'review', label: '复习中' }, { id: 'mastered', label: '已掌握' },
];
const PAGE_SIZE = 24;

export default function RecitePage() {
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const [kind, setKind] = useState(String(sp.get('kind') || ''));
  const [scope, setScope] = useState(String(sp.get('scope') || ''));
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('default');
  const [q, setQ] = useState('');
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setErr('');
    try {
      const qs = new URLSearchParams({ kind, status, sort, q, limit: String(PAGE_SIZE), offset: String(offset) });
      if (scope) qs.set('scope', scope);
      setData(await apiGet(`/api/recite?${qs.toString()}`));
    } catch (e: any) { setErr(e.message); } finally { setLoading(false); }
  }, [kind, status, sort, q, offset, scope]);
  useEffect(() => { load(); }, [load]);

  const pickKind = (k: string) => { setKind(k); setOffset(0); const next = new URLSearchParams(sp); if (k) next.set('kind', k); else next.delete('kind'); setSp(next, { replace: true }); };
  const toggleScope = () => {
    const nextScope = scope === 'poems' ? '' : 'poems';
    setScope(nextScope); setOffset(0);
    const next = new URLSearchParams(sp); if (nextScope) next.set('scope', 'poems'); else next.delete('scope'); setSp(next, { replace: true });
  };

  const counts = data?.counts || { all: 0, new: 0, due: 0, learning: 0, review: 0, mastered: 0, byKind: {} };
  const kinds = data?.kinds || [];
  const items = data?.items || [];
  const total = data?.total || 0;

  return (
    <div>
      <PageHead
        title="公式馆"
        sub="公式定理、概念定义、常用结论、几何模型、易错陷阱、解题方法……每条配一张原创图景画面与四个记忆钩子；评分后按遗忘曲线安排复习。只显示当前册次及以前学过的内容。"
        actions={
          <>
            <button className="btn btn-ghost btn-sm" onClick={() => nav('/study?mode=review')}><Library size={15} /> 到期复习</button>
            <button className="btn btn-primary btn-sm" onClick={() => nav('/study?mode=new')}><Sparkles size={15} /> 开始图景新记</button>
          </>
        }
      />

      <div className="kind-tabs">
        <button className={`kind-tab ${kind === '' ? 'active' : ''}`} onClick={() => pickKind('')}>
          <b>全部</b><span>10 类共 {counts.all} 张</span>
        </button>
        {kinds.map((k: any) => {
          const Icon = KIND_ICONS[k.id] || Library;
          const c = counts.byKind?.[k.id] || { total: 0, mastered: 0, due: 0, tracked: 0 };
          return (
            <button key={k.id} className={`kind-tab ${kind === k.id ? 'active' : ''}`} onClick={() => pickKind(k.id)}>
              <b><Icon size={14} /> {k.name}</b>
              <span>{k.desc} · {c.mastered}/{c.total}</span>
              {c.due > 0 && <em>{c.due} 张待复习</em>}
            </button>
          );
        })}
      </div>

      <div className="filter-bar">
        <div className="search-box">
          <Search size={15} />
          <input className="input" placeholder="搜索公式、定理、章节…" value={q} onChange={(e) => { setQ(e.target.value); setOffset(0); }} />
        </div>
        <div className="chip-row">
          <button className={`chip chip-btn ${scope === 'poems' ? 'chip-active' : ''}`} onClick={toggleScope} title="只显示已学册次的公式定理清单">公式定理清单</button>
          {STATUS_TABS.map((s) => (
            <button key={s.id} className={`chip chip-btn ${status === s.id ? 'chip-active' : ''}`} onClick={() => { setStatus(s.id); setOffset(0); }}>
              {s.label}{(counts as any)[s.id] !== undefined ? ` ${(counts as any)[s.id]}` : ''}
            </button>
          ))}
        </div>
        <select className="input filter-select" style={{ maxWidth: 140 }} value={sort} onChange={(e) => { setSort(e.target.value); setOffset(0); }}>
          <option value="default">默认排序</option>
          <option value="frequency">按中考频度</option>
          <option value="weak">按薄弱程度</option>
        </select>
      </div>

      {loading ? <div className="card"><Loading text="正在取出公式卡…" /></div>
        : err ? <div className="card">加载失败：{err} <button className="btn btn-soft btn-sm" onClick={load}>重试</button></div>
        : items.length === 0 ? (
          <div className="card"><div className="empty"><div className="empty-art">数</div><div className="empty-title">这个筛选下暂时没有条目</div><div className="empty-desc">换个类别或清空搜索词试试。</div></div></div>
        ) : (
          <>
            <div className="recite-grid">
              {items.map((it: any) => {
                const Icon = KIND_ICONS[it.kind] || Library;
                return (
                  <button key={it.id} className="recite-card" onClick={() => nav(`/recite/${it.id}`)}>
                    <div className="recite-card-art">
                      <span className="recite-card-kind"><Badge tone="coral"><Icon size={11} /> {kinds.find((k: any) => k.id === it.kind)?.name || it.kind}</Badge></span>
                      <span className="recite-card-freq" title={`中考频度 ${it.frequency || 1} / 5`}>{Array.from({ length: 5 }, (_, i) => <Star key={i} size={9} fill={i < (it.frequency || 1) ? '#ffd166' : 'none'} stroke="#ffd166" strokeWidth={1.4} />)}</span>
                      <ReciteArt scene={it.scene} palette={it.palette} caption={it.caption} glyph={String(it.front || it.title || '').slice(0, 1)} compact />
                    </div>
                    <div className="recite-card-body">
                      <div className="recite-card-title">{it.title}{it.due && <Badge tone="red">待复习</Badge>}</div>
                      <div className="recite-card-front">{it.front && it.front !== it.title ? it.front : it.zh}</div>
                      <div className="recite-card-foot">
                        <span className="recite-card-source">{it.source}</span>
                        <StateBadge state={it.state} due={it.due} />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="pager">
              <button className="btn btn-ghost btn-sm" disabled={offset <= 0} onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}><ChevronLeft size={14} /> 上一页</button>
              <span>第 {Math.floor(offset / PAGE_SIZE) + 1} / {Math.max(1, Math.ceil(total / PAGE_SIZE))} 页 · 共 {total} 张</span>
              <button className="btn btn-ghost btn-sm" disabled={offset + PAGE_SIZE >= total} onClick={() => setOffset(offset + PAGE_SIZE)}>下一页 <ChevronRight size={14} /></button>
            </div>
          </>
        )}
    </div>
  );
}
