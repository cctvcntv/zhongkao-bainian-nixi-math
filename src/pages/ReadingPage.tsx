import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Clock3, ListChecks, Volume2, Minus, Plus, BookOpen, Quote, GraduationCap, CheckCircle2, XCircle, ArrowRight, Lightbulb, NotebookPen } from 'lucide-react';
import { apiGet, apiPost, speakText, stopSpeak, refreshShell } from '../api';
import { Loading, Badge, PageHead, useToast, Ring } from '../components/ui';

export default function ReadingPage() {
  const nav = useNavigate();
  const { id } = useParams();
  const toast = useToast();
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState('');
  const [fs, setFs] = useState(17.5);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [openDiscuss, setOpenDiscuss] = useState<Record<number, boolean>>({});
  const startRef = useRef(Date.now());

  const load = () => apiGet(`/api/readings/${encodeURIComponent(String(id))}`).then((d) => { setData(d); startRef.current = Date.now(); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); return () => stopSpeak(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const paragraphs = useMemo(() => String(data?.reading?.body || '').split(/\n{2,}/).filter(Boolean), [data]);
  if (err) return <div className="card">加载失败：{err} <button className="btn btn-soft btn-sm" onClick={() => nav('/reading')}>返回精讲列表</button></div>;
  if (!data) return <div className="card"><Loading text="正在展开例题精讲…" /></div>;
  const r = data.reading;
  const pal = r.palette || ['#0d1326', '#c53d2f', '#e2b45a'];
  const quiz = r.quiz || [];
  const answeredCount = quiz.filter((_: any, i: number) => answers[i] !== undefined).length;

  const submit = async () => {
    if (answeredCount < quiz.length) { toast(`还有 ${quiz.length - answeredCount} 题未作答`, 'info'); return; }
    setBusy(true);
    try {
      const res = await apiPost(`/api/readings/${r.id}/submit`, { answers: quiz.map((_: any, i: number) => answers[i]), durationMs: Date.now() - startRef.current });
      setResult(res); refreshShell();
      apiGet(`/api/readings/${encodeURIComponent(String(id))}`).then((d) => setData(d)).catch(() => {});
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
    } catch (e: any) { toast(e.message || '提交失败'); }
    setBusy(false);
  };

  return (
    <div>
      <PageHead
        title="每日精讲"
        sub={`${r.category} · ${r.author} · ${r.subtitle}`}
        actions={<button className="btn btn-ghost btn-sm" onClick={() => nav('/reading')}><ArrowLeft size={15} /> 返回精讲列表</button>}
      />

      <div className="pb-hero">
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div className="reading-meta-row">
            <Badge tone="coral">{r.category}</Badge>
            {(r.tags || []).slice(0, 3).map((t: string) => <span key={t} className="chip">{t}</span>)}
          </div>
          <div className="pb-hero-title" style={{ fontFamily: 'var(--serif)' }}>{r.title}</div>
          <div className="pb-hero-sub" style={{ color: '#f0c674', fontWeight: 600 }}>{r.author} · {r.subtitle}</div>
          <div className="pb-hero-sub">{r.lead}</div>
          <div className="reading-rec-meta" style={{ marginTop: 10, color: 'rgba(248,244,236,.72)' }}>
            <span><Clock3 size={13} /> 约 {r.minutes} 分钟</span>
            <span><ListChecks size={13} /> {quiz.length} 道变式检测</span>
            <span><NotebookPen size={13} /> 已做 {data.attempts?.length || 0} 次{data.attempts?.[0]?.total ? ` · 最近 ${data.attempts[0].score}/${data.attempts[0].total}` : ''}</span>
          </div>
        </div>
      </div>

      <div className="reading-toolbar">
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-soft btn-sm" onClick={() => { const ok = speakText(`${r.title}。${r.body || ''}`); if (!ok) toast('当前浏览器不支持语音朗读'); }}><Volume2 size={14} /> 朗读题目与解答</button>
          <button className="btn btn-ghost btn-sm" onClick={() => speakText(r.title)}><Volume2 size={14} /> 读标题</button>
        </div>
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <span className="small muted">字号</span>
          <div className="font-stepper">
            <button className="icon-btn" onClick={() => setFs((v) => Math.max(14, Math.round((v - 0.5) * 10) / 10))}><Minus size={14} /></button>
            <span>{Math.round((fs - 10) * 1.6)}</span>
            <button className="icon-btn" onClick={() => setFs((v) => Math.min(22, Math.round((v + 0.5) * 10) / 10))}><Plus size={14} /></button>
          </div>
          {result && <Badge tone={result.score >= Math.ceil(result.total * 0.6) ? 'green' : 'amber'}>本次 {result.score}/{result.total}</Badge>}
        </div>
      </div>

      <div className="reading-layout">
        <div>
          <div className="card reading-article">
            {r.background && (
              <div className="para-note" style={{ marginTop: 0, marginBottom: 16 }}>
                <BookOpen size={15} />
                <span><b>题目背景：</b>{r.background}</span>
              </div>
            )}
            {paragraphs.map((para: string, i: number) => (
              <div key={i} className="reading-para-block">
                <div className="para-head"><span className="para-no">{String(i + 1).padStart(2, '0')}</span></div>
                <p className="reading-para" style={{ fontSize: fs }}>
                  {para.split('\n').map((line, j) => <span key={j}>{j > 0 && <br />}{line}</span>)}
                </p>
              </div>
            ))}
            {r.translation && (
              <div className="para-zh">
                <div className="row" style={{ gap: 6, marginBottom: 4 }}><span className="badge badge-violet">思路点拨</span></div>
                <div style={{ whiteSpace: 'pre-wrap' }}>{r.translation}</div>
              </div>
            )}
            {r.notes?.length > 0 && (
              <div className="mt-3">
                <div className="card-title" style={{ fontSize: 14 }}><BookOpen size={15} /> 关键步骤</div>
                <div className="note-table">
                  {r.notes.map((n: any) => <div key={n.word} className="note-item"><b>{n.word}</b><span>{n.text}</span></div>)}
                </div>
              </div>
            )}
            {r.quote && (
              <div className="reading-quote"><Quote size={14} style={{ verticalAlign: -2, marginRight: 4 }} />{r.quote}</div>
            )}
            {r.appreciation && (
              <div className="appreciation-box mt-3">
                <div className="ap-title"><GraduationCap size={16} /> 方法总结 · 这类题怎么想、怎么写</div>
                <div>{r.appreciation}</div>
              </div>
            )}
            <div className="reading-endnote mt-3">— 看懂之后，自己重做一遍，再完成下面的追问与变式检测 —</div>
          </div>

          {r.discuss?.length > 0 && (
            <div className="card mt-4">
              <div className="card-title"><Lightbulb size={17} /> 追问 · 变式思考 <span className="small muted" style={{ fontWeight: 400 }}>· 先自己写思路，再看参考答案</span></div>
              <div className="discuss-list">
                {r.discuss.map((d: any, i: number) => (
                  <div key={i} className="discuss-item">
                    <div className="discuss-q"><span className="qdot">{i + 1}</span><span>{d.q}</span></div>
                    {d.hint && <div className="discuss-hint">提示：{d.hint}</div>}
                    <div className="mt-2" style={{ marginLeft: 30 }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => setOpenDiscuss((o) => ({ ...o, [i]: !o[i] }))}>{openDiscuss[i] ? '收起参考答案' : '查看参考答案'}</button>
                    </div>
                    {openDiscuss[i] && <div className="discuss-answer">{d.answer}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="card mt-4 quiz-card" id="quiz">
            <div className="row between wrap" style={{ gap: 10 }}>
              <div>
                <div className="card-title"><ListChecks size={17} /> 变式检测 <span className="small muted" style={{ fontWeight: 400 }}>· 选择后提交，即时判分与解析</span></div>
                <div className="card-sub">检测不是目的，而是帮你发现“听懂了但不会做”的地方</div>
              </div>
              <div className="quiz-progress-chip"><b>{answeredCount}</b> / {quiz.length} 已作答</div>
            </div>

            {result && (
              <div className="row mt-3" style={{ gap: 14, flexWrap: 'wrap' }}>
                <Ring value={result.total ? result.score / result.total : 0} size={84} stroke={8} color={result.score >= Math.ceil(result.total * 0.6) ? 'var(--green)' : 'var(--amber)'}>
                  <div style={{ fontFamily: 'var(--serif)', fontSize: 19, fontWeight: 700 }}>{result.score}/{result.total}</div>
                </Ring>
                <div className="grow">
                  <div className="strong" style={{ fontSize: 16 }}>{result.score === result.total ? '全对！这道题你是真会了。' : result.score >= Math.ceil(result.total * 0.6) ? '做得不错，看看错题错在哪一步。' : '别急，先看解析，再回精讲对照关键步骤。'}</div>
                  <div className="small muted mt-1">获得 {result.xpEarned} XP；错题解析里标注了关键步骤与易错点。</div>
                  <div className="row mt-2" style={{ gap: 8, flexWrap: 'wrap' }}>
                    <button className="btn btn-soft btn-sm" onClick={() => { setResult(null); setAnswers({}); startRef.current = Date.now(); }}>再做一次</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => nav('/reading')}>换一题 <ArrowRight size={14} /></button>
                  </div>
                </div>
              </div>
            )}

            <div className="quiz-list">
              {quiz.map((q: any, i: number) => {
                const picked = answers[i];
                const detail = result?.detail?.[i];
                return (
                  <div key={i} className={`quiz-item ${detail ? (detail.correct ? 'is-right' : 'is-wrong') : ''}`}>
                    <div className="quiz-q"><span className="quiz-qno">{i + 1}</span><span>{q.q}</span></div>
                    <div className="quiz-options">
                      {q.options.map((opt: string, j: number) => {
                        const selected = picked === j;
                        let cls = 'quiz-opt';
                        if (selected) cls += ' selected';
                        if (detail) {
                          cls = 'quiz-opt';
                          if (j === detail.answer) cls += ' correct';
                          else if (selected) cls += ' wrong';
                        }
                        return (
                          <button key={j} className={cls} disabled={!!result} onClick={() => setAnswers((a) => ({ ...a, [i]: j }))}>
                            <span className="opt-letter">{'ABCDEFG'[j]}</span>
                            <span className="opt-text">{opt}</span>
                            {detail && j === detail.answer && <CheckCircle2 size={17} />}
                            {detail && selected && j !== detail.answer && <XCircle size={17} />}
                          </button>
                        );
                      })}
                    </div>
                    {detail && <div className={`quiz-explain ${detail.correct ? 'right' : 'wrong'}`}><b>{detail.correct ? '答对了：' : '答错了，正确答案是 ' + ('ABCDEFG'[detail.answer] || '') + '：'}</b>{detail.explain}</div>}
                  </div>
                );
              })}
            </div>

            {!result && (
              <div className="quiz-foot">
                <span className="small muted">全部作答后提交，系统会逐题给出解析与易错点。</span>
                <button className="btn btn-primary" disabled={busy || answeredCount < quiz.length} onClick={submit}>{busy ? '判分中…' : '提交检测'} <ArrowRight size={15} /></button>
              </div>
            )}
          </div>
        </div>

        <div className="reading-aside">
          <div className="card">
            <div className="card-title" style={{ fontSize: 14.5 }}>精讲提示</div>
            <div className="small muted" style={{ marginTop: 6, lineHeight: 1.8 }}>{r.lead}</div>
            {r.background && <div className="small" style={{ marginTop: 8, lineHeight: 1.8, color: 'var(--ink-2)' }}>{r.background}</div>}
            <div className="reading-strategy">
              <div><b>读题</b><span>圈出条件、所求与限制词，先判断考什么。</span></div>
              <div><b>动笔</b><span>盖住解答自己写关键步骤，卡住的地方做记号。</span></div>
              <div><b>复盘</b><span>对照精讲弄懂每一步，再做变式检测。</span></div>
            </div>
          </div>
          <div className="card">
            <div className="card-title" style={{ fontSize: 14.5 }}>本题检测记录</div>
            <div className="reading-attempts">
              {(data.attempts || []).length === 0 && <div className="small muted">还没有检测记录，读完就可以试一次。</div>}
              {(data.attempts || []).map((a: any) => {
                const ms = a.duration_ms || 0;
                const dur = ms >= 60000 ? `${Math.round(ms / 60000)} 分钟` : `${Math.max(1, Math.round(ms / 1000))} 秒`;
                const when = a.finished_at ? new Date(a.finished_at).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
                return (
                  <div key={a.id} className="reading-attempt-row">
                    <CheckCircle2 size={13} color="var(--green)" />
                    <span>{a.score}/{a.total} 题</span>
                    <span className="muted">·</span>
                    <span>{dur}</span>
                    <span className="muted" style={{ marginLeft: 'auto' }}>{when}</span>
                  </div>
                );
              })}
            </div>
            {data.attempts?.length > 0 && <div className="small muted mt-2">重复检测不会重复加分，但能加深对这道题的理解。</div>}
          </div>
          <div className="card card-soft">
            <div className="row between">
              <div><div className="card-title" style={{ fontSize: 14 }}>精讲延伸</div><div className="small muted" style={{ marginTop: 3 }}>把这道题的方法用到同类题里</div></div>
              <button className="btn btn-soft btn-sm" onClick={() => nav('/playbook')}>题型攻略 <ArrowRight size={13} /></button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
