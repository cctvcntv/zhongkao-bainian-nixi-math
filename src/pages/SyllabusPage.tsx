import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Target, CheckCircle2, Circle, PlayCircle, Star, BookOpen, Compass, Library, ArrowRight, ScrollText, Sparkles, MapPin, Check } from 'lucide-react';
import { apiGet } from '../api';
import { Loading, PageHead, Ring, Bar, Badge } from '../components/ui';

const KIND_LABEL: Record<string, string> = { gongshi: '公式定理', gainian: '概念定义', jielun: '常用结论', moxing: '几何模型', yicuo: '易错陷阱', sixiang: '思想方法', fangfa: '解题方法', yingyong: '应用模型', jisuan: '速算技巧', shihua: '数学史话' };
const STATUS_META: Record<string, { label: string; tone: any }> = {
  passed: { label: '已通关', tone: 'green' }, learning: { label: '进行中', tone: 'amber' }, todo: { label: '未开始', tone: 'violet' }, excluded: { label: '尚未学到', tone: 'violet' },
};

export default function SyllabusPage() {
  const nav = useNavigate();
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState('');
  const [showAllPoems, setShowAllPoems] = useState(false);
  useEffect(() => { apiGet('/api/syllabus').then(setData).catch((e) => setErr(e.message)); }, []);

  const chapterGroups = useMemo(() => {
    if (!data) return [] as any[];
    const out: any[] = [];
    for (const b of data.books || []) {
      const bPoints = (data.points || []).filter((p: any) => p.book === b.id);
      const chapters: string[] = [];
      for (const p of bPoints) if (!chapters.includes(p.chapter)) chapters.push(p.chapter);
      for (const ch of chapters) out.push({ book: b, chapter: ch, points: bPoints.filter((p: any) => p.chapter === ch) });
    }
    return out;
  }, [data]);

  if (err) return <div className="card">加载失败：{err}</div>;
  if (!data) return <div className="card"><Loading text="正在按教材册次与章节计算知识点掌握度…" /></div>;

  const { stage, book, books, modules, points, summary, poems, howTo } = data;
  const poemDetails = poems.details || [];
  const unmastered = poemDetails.filter((p: any) => !p.mastered);
  const shownPoems = showAllPoems ? poemDetails : unmastered.slice(0, 16);
  const groups: string[] = Object.keys(poems.byGroup || {});
  const moduleName = (id: string) => (modules || []).find((m: any) => m.id === id)?.name || '';

  return (
    <div>
      <PageHead
        title="知识点地图"
        sub={`按人教版（2024 版）教材章节顺序铺开，只显示当前册次（${book.label}）及以前学过的内容：每个知识点都有一句人话解读、考频、掌握度与直达练习。掌握度全部来自你的真实学习记录。`}
        actions={<button className="btn btn-primary btn-sm" onClick={() => nav('/study?mode=mixed')}><Sparkles size={15} /> 开始今日学习</button>}
      />

      <div className="rp-hero">
        <Ring value={summary.mastery / 100} size={142} stroke={11} color="#e2b45a" track="rgba(255,255,255,.14)">
          <div>
            <div className="ring-num" style={{ fontSize: 34 }}>{summary.mastery}<small style={{ fontSize: 14 }}>%</small></div>
            <div className="ring-cap">已学知识点掌握度</div>
          </div>
        </Ring>
        <div className="rp-hero-main">
          <div className="rp-hero-title">{stage.label} · {book.label} · 知识点通关 {summary.passed} / {summary.totalActive}</div>
          <div className="rp-hero-sub">{book.note}</div>
          <div className="rp-hero-sub">本学段结构：{stage.structureText}。通关线：知识点掌握度 ≥ 80%。</div>
          <div className="rp-pills">
            <span className="rp-pill"><CheckCircle2 size={13} /> 已通关 {summary.passed}</span>
            <span className="rp-pill"><PlayCircle size={13} /> 进行中 {summary.learning}</span>
            <span className="rp-pill"><Circle size={13} /> 未开始 {summary.todo}</span>
            <span className="rp-pill"><ScrollText size={13} /> 公式定理清单：已掌握 {poems.mastered}/{poems.total}</span>
            <span className="rp-pill"><MapPin size={13} /> 当前：{book.label}</span>
          </div>
          <div className="hero-cta" style={{ marginTop: 12 }}>
            <button className="btn btn-light btn-sm" onClick={() => nav('/recite?scope=poems')}><Library size={14} /> 去记公式定理</button>
            <button className="btn btn-outline-light btn-sm" onClick={() => nav('/practice/set-daily')}><Target size={14} /> 当前册次每日一练</button>
            <button className="btn btn-outline-light btn-sm" onClick={() => nav('/playbook')}><Compass size={14} /> 题型攻略</button>
          </div>
        </div>
      </div>

      <div className="card mt-4">
        <div className="row between wrap" style={{ gap: 10 }}>
          <div>
            <div className="card-title"><MapPin size={17} /> 教材进度 · 按册次顺序</div>
            <div className="card-sub">只解锁当前册次及以前的内容；后续册次的题目、公式卡与攻略不会提前出现，避免超前于校内进度。</div>
          </div>
        </div>
        <div className="row mt-2" style={{ gap: 8, flexWrap: 'wrap' }}>
          {(books || []).map((b: any) => (
            <span key={b.id} className={`chip ${b.id === book.id ? 'chip-active' : ''}`} title={b.note}>
              {b.id === book.id ? <Check size={12} style={{ verticalAlign: -2 }} /> : null} {b.label} · {b.total} 个知识点
            </span>
          ))}
        </div>
      </div>

      <div className="sy-grid mt-4">
        <div className="card">
          <div className="row between wrap">
            <div>
              <div className="card-title"><ScrollText size={17} /> 公式定理清单（已学册次）</div>
              <div className="card-sub">共 {poems.total} 条 · 题库覆盖 {poems.covered} 条 · 已掌握 {poems.mastered} 条 · 已开始 {poems.started} 条</div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => nav('/recite?scope=poems')}>去公式馆看全部 <ArrowRight size={13} /></button>
          </div>
          <div className="sy-poem-groups">
            {groups.map((g) => {
              const d = poems.byGroup?.[g] || { total: 0, covered: 0, started: 0, mastered: 0 };
              return (
                <div key={g} className="sy-poem-group">
                  <div className="row between"><span className="strong">{g} {d.total} 条</span><span className="small muted">掌握 {d.mastered}/{d.total} · 覆盖 {d.covered}/{d.total}</span></div>
                  <div className="mt-1"><Bar value={d.total ? d.mastered / d.total : 0} height={7} color="var(--coral)" /></div>
                </div>
              );
            })}
          </div>
          <div className="sy-poem-chips">
            {shownPoems.map((p: any) => (
              <span key={p.name} className={`sy-poem-chip ${p.mastered ? 'on' : ''} ${p.started ? 'doing' : ''}`} title={`${p.formula || ''} · ${p.book || ''} ${p.chapter || ''}`}>
                {p.mastered ? <CheckCircle2 size={11} /> : <Circle size={11} />}{p.name}
              </span>
            ))}
            {unmastered.length === 0 && <span className="small muted">已学册次的公式定理已全部掌握，太强了！</span>}
          </div>
          {unmastered.length > 16 && (
            <button className="btn btn-ghost btn-sm mt-2" onClick={() => setShowAllPoems((v) => !v)}>{showAllPoems ? '收起' : `展开全部 ${unmastered.length} 条未掌握公式`}</button>
          )}
          <div className="small muted mt-2">清单按册次排列：小初衔接 / 七上 / 七下 / 八上 / 八下 / 九上 / 九下；点击「去公式馆看全部」可按清单筛选公式卡。</div>
        </div>

        <div className="grid" style={{ gap: 14 }}>
          <div className="card">
            <div className="card-title"><Sparkles size={17} /> 下一步优先攻克</div>
            <div className="card-sub">按「考频高 + 掌握度低」排序，一次只盯 1–3 个知识点</div>
            <div className="sy-next">
              {(summary.nextPoints || []).map((p: any, i: number) => (
                <div key={p.id} className="sy-next-item">
                  <span className="sy-next-no">{i + 1}</span>
                  <div className="grow"><b>{p.name}</b><span>{p.bookLabel} · {p.chapter} · {p.plain}</span></div>
                  <span className="sy-next-score">{p.mastery}%</span>
                </div>
              ))}
              {(!summary.nextPoints || summary.nextPoints.length === 0) && <div className="small muted mt-2">已学知识点全部通关，可以去做套卷或给同学讲题了。</div>}
            </div>
          </div>
          <div className="card card-dark">
            <div className="card-title" style={{ color: '#fff8ec' }}><Target size={16} color="#e2b45a" /> 怎么用这张地图</div>
            <div className="sy-howto">
              {(howTo || []).map((t: string, i: number) => <div key={i}><span>{i + 1}</span><p>{t}</p></div>)}
            </div>
          </div>
        </div>
      </div>

      <div className="card mt-4">
        <div className="row between wrap">
          <div>
            <div className="card-title"><BookOpen size={17} /> 六维模块进度（已学册次）</div>
            <div className="card-sub">按本学段权重观察各模块掌握情况，点击可进入对应专项</div>
          </div>
        </div>
        <div className="grid mt-3" style={{ gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
          {(modules || []).map((m: any) => (
            <div key={m.id} className="card card-soft" style={{ padding: 14 }}>
              <div className="row between"><span className="strong">{m.name}</span><Badge tone={m.mastery >= 80 ? 'green' : 'violet'}>{m.mastery}%</Badge></div>
              <div className="small muted" style={{ margin: '4px 0 8px' }}>{m.desc}</div>
              <Bar value={m.mastery / 100} height={6} color={m.mastery >= 80 ? 'var(--green)' : 'var(--coral)'} />
              <div className="tiny muted mt-1">通关 {m.passed}/{m.activeTotal} · 共 {m.total} 个知识点</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card-title mt-4" style={{ marginBottom: 10 }}>
        <BookOpen size={17} style={{ verticalAlign: -3 }} /> 按教材章节看知识点 <span className="small muted" style={{ fontWeight: 400 }}>· 顺序与人教版（2024 版）七上至九下一致</span>
      </div>

      {chapterGroups.map((g: any) => (
        <div key={`${g.book.id}-${g.chapter}`} className="card mt-3 sy-module">
          <div className="row between wrap sy-module-head">
            <div>
              <div className="card-title"><Target size={17} /> {g.book.label} · {g.chapter}</div>
              <div className="card-sub">共 {g.points.length} 个知识点 · {g.book.grade}</div>
            </div>
          </div>
          <div className="sy-points">
            {g.points.map((p: any) => (
              <div key={p.id} className={`sy-point ${p.status}`}>
                <div className="sy-point-top">
                  <b className="sy-point-name">{p.name}</b>
                  <span className="sy-freq" title={`中考考频 ${p.frequency}/5`}>{Array.from({ length: 5 }, (_, i) => <Star key={i} size={9} fill={i < p.frequency ? '#c8902b' : 'none'} stroke="#c8902b" strokeWidth={1.4} />)}</span>
                  <Badge tone={STATUS_META[p.status]?.tone || 'violet'}>{STATUS_META[p.status]?.label || p.status}</Badge>
                </div>
                <div className="sy-point-plain">{p.plain}</div>
                <div className="sy-point-bar"><Bar value={p.mastery / 100} height={6} color={p.mastery >= 80 ? 'var(--green)' : p.mastery > 0 ? 'var(--coral)' : '#e6dcc7'} /><span>{p.mastery}%</span></div>
                <div className="sy-point-evidence">{moduleName(p.module)} · {p.evidence}</div>
                <div className="sy-point-links">
                  {(p.playbooks || []).slice(0, 1).map((pid: string) => <button key={pid} className="sy-link" onClick={() => nav(`/playbook/${pid}`)}><Compass size={12} /> 攻略</button>)}
                  {(p.sets || []).slice(0, 1).map((sid: string) => <button key={sid} className="sy-link" onClick={() => nav(`/practice/${sid}`)}><Target size={12} /> 去练</button>)}
                  {(p.reciteKinds || []).slice(0, 1).map((k: string) => <button key={k} className="sy-link" onClick={() => nav(`/recite?kind=${k}`)}><Library size={12} /> 去记{KIND_LABEL[k] || ''}</button>)}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
