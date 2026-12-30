import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, ListChecks, AlertTriangle, Quote, ChevronRight, CheckCircle2, XCircle, ArrowRight, Sparkles } from 'lucide-react';
import { apiGet } from '../api';
import { Loading, Badge, PageHead, useToast } from '../components/ui';

export default function PlaybookDetailPage() {
  const nav = useNavigate();
  const { id } = useParams();
  const toast = useToast();
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState('');
  const [picked, setPicked] = useState<number | null>(null);

  useEffect(() => {
    setPicked(null);
    apiGet(`/api/playbooks/${encodeURIComponent(String(id))}?view=1`).then(setData).catch((e) => setErr(e.message));
  }, [id]);

  if (err) return <div className="card">加载失败：{err} <button className="btn btn-soft btn-sm" onClick={() => nav('/playbook')}>返回题型攻略</button></div>;
  if (!data) return <div className="card"><Loading text="正在打开这份攻略…" /></div>;
  const p = data.playbook;
  const drill = p.miniDrill || {};
  const drillAnswered = picked !== null;

  return (
    <div>
      <PageHead
        title="题型攻略"
        sub={`${p.section} · ${p.genre}`}
        actions={<button className="btn btn-ghost btn-sm" onClick={() => nav('/playbook')}><ArrowLeft size={15} /> 全部题型</button>}
      />

      <div className="pb-hero">
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            <span className="pb-order" style={{ background: '#e2b45a', color: '#1b1f2c' }}>{String(p.order).padStart(2, '0')}</span>
            <span className="badge badge-ink" style={{ background: 'rgba(255,255,255,.14)' }}>{p.badge}</span>
            <span className="chip">{p.section}</span>
          </div>
          <div className="pb-hero-title">{p.title}</div>
          {p.plain && <div className="pb-hero-sub" style={{ color: '#ffe1d6', fontWeight: 600 }}>人话版：{p.plain}</div>}
          <div className="pb-hero-sub">{p.summary}</div>
          <div className="pb-hero-meta">
            {(p.abilities || []).map((a: string) => <span key={a} className="chip">{a}</span>)}
            {(p.page || p.examPattern) && <span className="chip">出题规律 {p.examPattern?.length || 0} 条</span>}
            <span className="chip">解题模板 {p.templates?.length || 0} 个</span>
            {!data.isCommon && <span className="chip">{data.forStage ? '本学段专属' : `${data.ownerLabel}专属`}</span>}
          </div>
        </div>
      </div>

      {data.forStage === false && (
        <div className="card card-soft mt-3" style={{ borderColor: 'rgba(197,61,47,.35)' }}>
          <div className="small" style={{ color: 'var(--ink-2)', lineHeight: 1.8 }}>
            <b>提示：</b>这份攻略是「{data.ownerLabel}」的专属专项，你当前的学段不是{data.ownerLabel}。你仍然可以阅读，但本学段的每日一练与推荐不会组到它；如需专练，可在「设置 → 学段与册次」中切换（切换会重置未来 7 天计划）。
          </div>
        </div>
      )}

      <div className="card mt-4 pb-sec">
        <div className="card-title"><BookOpen size={17} /> 一、出题规律 <span className="small muted" style={{ fontWeight: 400 }}>· 命题人想考什么、怎么设问</span></div>
        <div className="pb-patterns">
          {(p.examPattern || []).map((t: string, i: number) => (
            <div key={i} className="pb-pattern"><span className="num">{i + 1}</span><span>{t}</span></div>
          ))}
        </div>
      </div>

      <div className="card mt-4 pb-sec">
        <div className="card-title"><Sparkles size={17} /> 二、解题模板 <span className="small muted" style={{ fontWeight: 400 }}>· 照着步骤走，先思路后计算</span></div>
        {(p.templates || []).map((t: any, i: number) => (
          <div key={i} className="pb-tpl">
            <div className="pb-tpl-head">
              <div className="pb-tpl-name"><span className="pb-order" style={{ width: 24, height: 24, fontSize: 12 }}>{i + 1}</span>{t.name}</div>
              <span className="pb-tpl-when">适用：{t.when}</span>
            </div>
            <div className="pb-tpl-body">
              <div className="pb-steps">
                {(t.steps || []).map((s: string, j: number) => (
                  <div key={j} className="pb-step"><span className="snum">{j + 1}</span><span>{s}</span></div>
                ))}
              </div>
              {t.example && <div className="pb-example"><b>示例：</b>{t.example}</div>}
            </div>
          </div>
        ))}
      </div>

      <div className="card mt-4 pb-sec">
        <div className="card-title"><AlertTriangle size={17} /> 三、易错点 <span className="small muted" style={{ fontWeight: 400 }}>· 这些坑，阅卷老师见得太多了</span></div>
        <div className="pb-pitfalls">
          {(p.pitfalls || []).map((t: string, i: number) => (
            <div key={i} className="pb-pitfall"><AlertTriangle size={14} /><span>{t}</span></div>
          ))}
        </div>
        <div className="pb-mn-banner"><Quote size={17} /> 口诀：{p.mnemonic}</div>
      </div>

      {drill.q && (
        <div className="card mt-4 pb-drill">
          <div className="card-title"><ListChecks size={17} /> 四、随堂小例题 <span className="small muted" style={{ fontWeight: 400 }}>· 先自己选，再看解析</span></div>
          <div className="pb-drill-q">{drill.q}</div>
          <div className="pb-drill-opts">
            {(drill.options || []).map((opt: string, i: number) => {
              const isAnswer = i === drill.answer;
              const isPicked = picked === i;
              let cls = 'pq-opt';
              if (drillAnswered) {
                cls = 'pq-opt';
                if (isAnswer) cls += ' correct';
                else if (isPicked) cls += ' wrong';
              } else if (isPicked) cls += ' selected';
              return (
                <button key={i} className={cls} disabled={drillAnswered} onClick={() => setPicked(i)}>
                  <span className="opt-letter">{'ABCDEFG'[i]}</span>
                  <span className="opt-text">{opt}</span>
                  {drillAnswered && isAnswer && <CheckCircle2 size={17} />}
                  {drillAnswered && isPicked && !isAnswer && <XCircle size={17} />}
                </button>
              );
            })}
          </div>
          {drillAnswered && (
            <div className={`pq-result ${picked === drill.answer ? 'right' : 'wrong'}`}>
              <div className="ans-line">{picked === drill.answer ? '答对了！' : `答错了，正确答案是 ${'ABCDEFG'[drill.answer] || ''}。`}</div>
              <div style={{ marginTop: 4 }}>{drill.explain}</div>
              <div className="pq-actions">
                <button className="btn btn-ghost btn-sm" onClick={() => setPicked(null)}>再做一次</button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="card mt-4" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <div className="strong">把这套方法练成手感</div>
          <div className="small muted" style={{ marginTop: 3 }}>{data.drillCount > 0 ? `该题型有 ${data.drillCount} 道配套专项题；做完看解析与模板，正确率稳定在 70% 以上再换下一题型。` : '可到「每日一练」选择混合题组进行综合训练。'}</div>
        </div>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          {data.hasSet && <button className="btn btn-primary" onClick={() => nav(`/practice/${data.setId || p.id}`)}>去做专项训练 <ArrowRight size={15} /></button>}
          <button className="btn btn-soft" onClick={() => nav('/practice/set-daily')}>每日一练 <ChevronRight size={15} /></button>
        </div>
      </div>
    </div>
  );
}
