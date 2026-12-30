import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Clock3, CheckCircle2, XCircle, Sparkles, ArrowRight, RefreshCw, Eye, ListChecks, Trophy, PenLine } from 'lucide-react';
import { apiGet, apiPost, refreshShell } from '../api';
import { Loading, Badge, PageHead, Ring, useToast } from '../components/ui';
import AiExplainModal from '../components/AiExplainModal';

const TYPE_LABEL: Record<string, string> = { choice: '选择题', fill: '填空题', short: '解答题' };
const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export default function PracticePlayPage() {
  const nav = useNavigate();
  const { id } = useParams();
  const toast = useToast();
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState('');
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [result, setResult] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [ai, setAi] = useState<{ open: boolean; title: string; body: any }>({ open: false, title: '', body: null });
  const startRef = useRef(Date.now());

  const load = useCallback(() => {
    setData(null); setErr(''); setAnswers({}); setRevealed({}); setResult(null); setElapsed(0); startRef.current = Date.now();
    apiGet(`/api/practice/sets/${encodeURIComponent(String(id))}`).then(setData).catch((e) => setErr(e.message));
  }, [id]);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (result) return;
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - startRef.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, [result]);

  const questions = data?.questions || [];
  const answeredCount = useMemo(() => questions.filter((q: any) => {
    const a = answers[q.id];
    if (!a) return false;
    if (q.type === 'choice') return a.choice !== undefined;
    if (q.type === 'fill') return String(a.text || '').trim().length > 0;
    return a.self !== undefined;
  }).length, [questions, answers]);

  if (err) return <div className="card">加载失败：{err} <button className="btn btn-soft btn-sm" onClick={() => nav('/practice')}>返回题组</button></div>;
  if (!data) return <div className="card"><Loading text="正在发卷…" /></div>;
  const set = data.set;

  const setChoice = (qid: string, j: number) => setAnswers((a) => ({ ...a, [qid]: { ...(a[qid] || {}), choice: j } }));
  const setText = (qid: string, v: string) => setAnswers((a) => ({ ...a, [qid]: { ...(a[qid] || {}), text: v } }));
  const setSelf = (qid: string, v: boolean) => setAnswers((a) => ({ ...a, [qid]: { ...(a[qid] || {}), self: v } }));

  const submit = async () => {
    if (answeredCount < questions.length) { toast(`还有 ${questions.length - answeredCount} 题未完成（解答题需对照参考答案自评）`, 'info'); return; }
    setBusy(true);
    try {
      const res = await apiPost(`/api/practice/sets/${set.id}/submit`, { answers, questionIds: questions.map((q: any) => q.id), durationMs: Date.now() - startRef.current });
      setResult(res); refreshShell();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e: any) { toast(e.message || '提交失败'); }
    setBusy(false);
  };

  const detailOf = (qid: string) => result?.detail?.find((d: any) => d.id === qid);

  return (
    <div>
      <PageHead
        title={set.title}
        sub={`${set.desc}${data.stage?.label ? ` · 当前学段：${data.stage.label}（${data.stage.structureText}）` : ''}`}
        actions={
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-ghost btn-sm" onClick={() => nav('/practice')}><ArrowLeft size={15} /> 全部题组</button>
            <div className="practice-timer"><Clock3 size={14} /> {fmt(elapsed)}</div>
          </div>
        }
      />

      {result && (
        <div className="result-hero">
          <Ring value={result.total ? result.score / result.total : 0} size={132} stroke={11} color="#e2b45a" track="rgba(255,255,255,.14)">
            <div>
              <div className="ring-num" style={{ fontSize: 32 }}>{result.accuracy}<small style={{ fontSize: 13 }}>%</small></div>
              <div className="ring-cap">正确率</div>
            </div>
          </Ring>
          <div className="grow" style={{ minWidth: 240 }}>
            <div className="result-title">{result.accuracy >= 85 ? '漂亮！这一组你已经拿稳了。' : result.accuracy >= 60 ? '基本过关，把错题的模板补齐。' : '先别灰心，逐题看解析，再回模板复盘。'}</div>
            <div className="result-sub">答对 {result.score} / {result.total} 题 · 用时 {fmt(elapsed)} · 获得 {result.xpEarned} XP · 错题可直接点「AI 讲解」听思路</div>
            <div className="result-actions">
              <button className="btn btn-light" onClick={load}><RefreshCw size={15} /> 再练一次</button>
              <button className="btn btn-outline-light" onClick={() => nav('/practice')}>换一组 <ArrowRight size={14} /></button>
              <button className="btn btn-outline-light" onClick={() => nav('/playbook')}>看题型攻略 <ArrowRight size={14} /></button>
            </div>
          </div>
        </div>
      )}

      {!result && (
        <div className="card card-soft" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            <Badge tone="violet"><ListChecks size={12} /> 共 {questions.length} 题</Badge>
            <Badge tone="amber">已完成 {answeredCount} 题</Badge>
            <span className="small muted">选择题直接选；填空题算完再填；解答题写完步骤后对照参考答案自评。</span>
          </div>
          <div style={{ flex: 1, minWidth: 120, maxWidth: 260 }}>
            <div className="bar" style={{ height: 7 }}><div className="bar-fill" style={{ width: `${questions.length ? (answeredCount / questions.length) * 100 : 0}%`, background: 'linear-gradient(90deg,#c53d2f,#d9a441)' }} /></div>
          </div>
        </div>
      )}

      <div className="practice-qlist mt-4">
        {questions.map((q: any, i: number) => {
          const a = answers[q.id] || {};
          const detail = detailOf(q.id);
          const cardCls = `pq-card ${detail ? (detail.correct ? 'is-right' : 'is-wrong') : ''}`;
          const userText = q.type === 'choice' ? (a.choice !== undefined ? `${'ABCDEFG'[a.choice]}. ${q.options?.[a.choice] ?? ''}` : '（未作答）') : String(a.text || '（未作答）');
          return (
            <div key={q.id} id={`q-${q.id}`} className={cardCls}>
              <div className="pq-head">
                <span className="pq-no">{i + 1}</span>
                <span className="pq-type">{TYPE_LABEL[q.type] || q.type} · {q.section}</span>
                {q.template && <Badge tone="violet">模板：{q.template}</Badge>}
                {(q.tags || []).slice(0, 2).map((t: string) => <Badge key={t}>{t}</Badge>)}
                {detail && <span style={{ marginLeft: 'auto' }}>{detail.correct ? <Badge tone="green"><CheckCircle2 size={11} /> 正确</Badge> : <Badge tone="red"><XCircle size={11} /> 错误</Badge>}</span>}
              </div>
              <div className="pq-stem">{q.stem}</div>

              {q.type === 'choice' && (
                <div className="pq-opts">
                  {(q.options || []).map((opt: string, j: number) => {
                    let cls = 'pq-opt';
                    if (detail) {
                      if (j === detail.answer) cls += ' correct';
                      else if (a.choice === j) cls += ' wrong';
                    } else if (a.choice === j) cls += ' selected';
                    return (
                      <button key={j} className={cls} disabled={!!result} onClick={() => setChoice(q.id, j)}>
                        <span className="opt-letter">{'ABCDEFG'[j]}</span>
                        <span className="opt-text">{opt}</span>
                        {detail && j === detail.answer && <CheckCircle2 size={17} />}
                        {detail && a.choice === j && j !== detail.answer && <XCircle size={17} />}
                      </button>
                    );
                  })}
                </div>
              )}

              {q.type === 'fill' && (
                <div className="pq-fill">
                  <input
                    className={`input ${detail ? (detail.correct ? 'is-right' : 'is-wrong') : ''}`}
                    placeholder="在这里写出答案（填空题只填结果，注意符号与单位）"
                    disabled={!!result}
                    value={a.text || ''}
                    onChange={(e) => setText(q.id, e.target.value)}
                  />
                  {!result && <span className="tiny muted">提示：生僻字可先用拼音代替，判分时会忽略标点与空格。</span>}
                </div>
              )}

              {q.type === 'short' && (
                <div className="pq-short">
                  <textarea
                    className="input"
                    placeholder="先写出你的完整解答步骤（设、列、解、验、答），写完后点“对照参考答案”自评…"
                    disabled={!!result}
                    value={a.text || ''}
                    onChange={(e) => setText(q.id, e.target.value)}
                  />
                  {!result && !revealed[q.id] && (
                    <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => setRevealed((r) => ({ ...r, [q.id]: true }))}><Eye size={14} /> 写完了，对照参考答案</button>
                    </div>
                  )}
                  {!result && revealed[q.id] && (
                    <>
                      <div className="pq-result"><b>参考答案：</b>{q.answerText}</div>
                      <div className="self-check">
                        <span>对照后自评：</span>
                        <button className={`self-btn ${a.self === true ? 'on-right' : ''}`} onClick={() => setSelf(q.id, true)}>基本答到要点（算对）</button>
                        <button className={`self-btn ${a.self === false ? 'on-wrong' : ''}`} onClick={() => setSelf(q.id, false)}>漏了要点或没写全（算错）</button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {detail && (
                <div className={`pq-result ${detail.correct ? 'right' : 'wrong'}`}>
                  <div className="ans-line">
                    {detail.correct ? '答对了！' : '正确答案 / 参考答案：'}
                    {!detail.correct && (detail.type === 'choice' ? `${'ABCDEFG'[detail.answer]}. ${detail.options?.[detail.answer] ?? ''}` : detail.answerText)}
                  </div>
                  <div style={{ marginTop: 5 }}><b>解析：</b>{detail.explain}</div>
                  {detail.template && <div className="tpl-line"><b>对应模板：</b>{detail.template}</div>}
                  <div className="pq-actions">
                    <button
                      className="btn btn-soft btn-sm"
                      onClick={() => setAi({
                        open: true,
                        title: `AI 讲解 · 第 ${i + 1} 题`,
                        body: {
                          kind: 'question', section: q.section, kindLabel: q.section, tags: q.tags,
                          stem: q.stem, options: q.options || [],
                          answer: detail.type === 'choice' ? detail.answer : undefined, answerText: detail.answerText,
                          userAnswer: detail.type === 'choice' ? a.choice : undefined, userText: detail.type === 'choice' ? '' : userText,
                          explain: detail.explain, template: detail.template,
                        },
                      })}
                    >
                      <Sparkles size={14} /> AI 讲解这道题
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!result && (
        <div className="practice-submit-bar">
          <div className="small muted"><PenLine size={13} style={{ verticalAlign: -2 }} /> 已完成 {answeredCount}/{questions.length} 题 · 提交后会逐题判分并显示参考答案、解析与模板</div>
          <button className="btn btn-primary" disabled={busy || answeredCount < questions.length} onClick={submit}>{busy ? '判分中…' : '提交并判分'} <Trophy size={15} /></button>
        </div>
      )}

      <AiExplainModal open={ai.open} onClose={() => setAi({ open: false, title: '', body: null })} title={ai.title} intro="AI 会回到题干与解析，讲清题眼、依据、错项陷阱与同类题模板；请以课本与原文为准。" body={ai.body} />
    </div>
  );
}
