import { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calculator, Send, RotateCcw, Trophy, BookOpen, ArrowRight, Lightbulb } from 'lucide-react';
import { apiPost, refreshShell } from '../api';
import { PageHead, Badge, useToast } from '../components/ui';
import { useAuth } from '../auth';

interface SpeedQ { q: string; ans: number; tip: string; label: string }

const ri = (a: number, b: number) => Math.floor(Math.random() * (b - a + 1)) + a;
const round = (x: number, n = 3) => Math.round(x * 10 ** n) / 10 ** n;

function randomQ(stage: string): SpeedQ {
  if (stage === 'chu') {
    const t = ri(1, 6);
    if (t === 1) { const a = ri(12, 89), b = ri(5, 40); return { q: `${a} + ${b}`, ans: a + b, tip: '整数加法，注意进位。', label: '整数加法' }; }
    if (t === 2) { const a = ri(30, 99), b = ri(5, a - 1); return { q: `${a} - ${b}`, ans: a - b, tip: '整数减法，不够减向前一位借 1。', label: '整数减法' }; }
    if (t === 3) { const a = ri(12, 29), b = ri(3, 9); return { q: `${a} × ${b}`, ans: a * b, tip: '两位数乘一位数，拆成整十数与个位分别乘。', label: '整数乘法' }; }
    if (t === 4) { const b = ri(3, 9), c = ri(4, 20); return { q: `${b * c} ÷ ${b}`, ans: c, tip: '除法想乘法：几乘除数等于被除数。', label: '整数除法' }; }
    if (t === 5) { const a = ri(1, 9), b = ri(1, 9); return { q: `0.${a} + 0.${b}`, ans: round((a + b) / 10, 1), tip: '小数加法小数点对齐。', label: '小数加法' }; }
    const a = ri(4, 8), b = ri(4, 8); return { q: `三角形两个内角分别为 ${a * 10}° 和 ${b * 10}°，第三个内角是多少度？`, ans: 180 - a * 10 - b * 10, tip: '三角形内角和是 180°。', label: '三角形内角和' };
  }
  if (stage === 'g1') {
    const t = ri(1, 7);
    if (t === 1) { const a = ri(3, 20), b = ri(3, 20); return { q: `-${a} + ${b}`, ans: b - a, tip: '异号相加取绝对值较大数的符号，用大绝对值减小绝对值。', label: '有理数加法' }; }
    if (t === 2) { const a = ri(2, 12), b = ri(2, 9); return { q: `(-${a}) × ${b}`, ans: -a * b, tip: '异号得负，绝对值相乘。', label: '有理数乘法' }; }
    if (t === 3) { const a = ri(2, 9), b = ri(2, 12); return { q: `-${a * b} ÷ ${a}`, ans: -b, tip: '异号得负，绝对值相除。', label: '有理数除法' }; }
    if (t === 4) { const n = ri(3, 5); return { q: `(-2)^${n}`, ans: (-2) ** n, tip: '负数的奇次幂是负数，偶次幂是正数。', label: '有理数乘方' }; }
    if (t === 5) { const a = ri(3, 25); return { q: `|-${a}|`, ans: a, tip: '绝对值表示到原点的距离，结果非负。', label: '绝对值' }; }
    if (t === 6) { const k = ri(2, 6), x = ri(2, 9), b = ri(1, 15); return { q: `方程 ${k}x + ${b} = ${k * x + b} 的解 x = ?`, ans: x, tip: '两边先减常数项，再两边同除以系数。', label: '一元一次方程' }; }
    const a = ri(3, 9), b = ri(3, 9), c = ri(1, 5); return { q: `当 x = -${a} 时，2x + ${b} 的值是多少？`, ans: -2 * a + b, tip: '代入负数要加括号：2×(-a)+b。', label: '代数式求值' };
  }
  if (stage === 'g2') {
    const t = ri(1, 7);
    if (t === 1) { const n = ri(2, 15); return { q: `√${n * n}`, ans: n, tip: '算术平方根取非负的那个平方根。', label: '二次根式' }; }
    if (t === 2) { const n = ri(2, 6); return { q: `∛${n * n * n}`, ans: n, tip: '立方根唯一，正数的立方根是正数。', label: '立方根' }; }
    if (t === 3) { const a = ri(2, 9); return { q: `(x + ${a})(x - ${a}) = x² - ?`, ans: a * a, tip: '平方差公式：(x+a)(x-a)=x²-a²。', label: '平方差公式' }; }
    if (t === 4) { const a = ri(1, 6); return { q: `(x + ${a})² = x² + ${2 * a}x + ?`, ans: a * a, tip: '完全平方公式：(x+a)²=x²+2ax+a²。', label: '完全平方公式' }; }
    if (t === 5) { const tri = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17]][ri(0, 3)]; return { q: `直角三角形两条直角边分别为 ${tri[0]} 和 ${tri[1]}，斜边是多少？`, ans: tri[2], tip: '勾股定理：a²+b²=c²。', label: '勾股定理' }; }
    if (t === 6) { const k = ri(1, 5), b = ri(-6, 8), x = ri(-4, 6); return { q: `一次函数 y = ${k}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)}，当 x = ${x} 时 y = ?`, ans: k * x + b, tip: '把 x 的值代入解析式按顺序计算。', label: '一次函数求值' }; }
    const k = ri(2, 6), x = ri(2, 9), b = ri(1, 12); return { q: `方程 ${k}x - ${b} = ${k * x - b} 的解 x = ?`, ans: x, tip: '移项变号，再两边同除以系数。', label: '解方程' };
  }
  // 初三
  const t = ri(1, 9);
  if (t === 1) { const v = [['sin30°', 0.5], ['cos60°', 0.5], ['tan45°', 1]][ri(0, 2)]; return { q: `${v[0]} 的值是多少？（分数或小数都可以）`, ans: Number(v[1]), tip: 'sin30°=1/2，cos60°=1/2，tan45°=1。', label: '特殊角三角函数' }; }
  if (t === 2) { const r1 = ri(1, 4), r2 = r1 + ri(1, 4); return { q: `方程 x² - ${r1 + r2}x + ${r1 * r2} = 0 的两根之和是多少？`, ans: r1 + r2, tip: '韦达定理：x₁+x₂=-b/a。', label: '根与系数关系' }; }
  if (t === 3) { const b = ri(3, 9), c = ri(1, 8); return { q: `一元二次方程 x² - ${2 * b}x + ${c} = 0 的判别式 Δ 是多少？`, ans: 4 * b * b - 4 * c, tip: 'Δ=b²-4ac，这里一次项系数是 -2b，所以 b²=4b²。', label: '根的判别式' }; }
  if (t === 4) { const h = ri(1, 5) * 2; return { q: `二次函数 y = x² - ${2 * h}x + 3 的对称轴是直线 x = ?`, ans: h, tip: '对称轴 x=-b/(2a)。', label: '二次函数对称轴' }; }
  if (t === 5) { const h = ri(-4, 4), k = ri(-6, 6); return { q: `二次函数 y = (x ${h >= 0 ? '-' : '+'} ${Math.abs(h)})² ${k >= 0 ? '+' : '-'} ${Math.abs(k)} 的最小值是多少？`, ans: k, tip: '顶点式 y=(x-h)²+k 的最小值是 k。', label: '二次函数最值' }; }
  if (t === 6) { const k = ri(2, 5) * 3; return { q: `反比例函数 y = ${k * 2}/x，当 x = ${k} 时 y = ?`, ans: 2, tip: '把 x 的值代入 y=k/x 计算。', label: '反比例函数' }; }
  if (t === 7) { const n = ri(2, 5); return { q: `袋中有 ${n} 个红球和 ${2 * n} 个白球，随机摸一个，摸到红球的概率是多少？（用分数或小数表示）`, ans: n / (3 * n), tip: '概率=红球数÷总球数=n/(3n)=1/3。', label: '简单概率' }; }
  if (t === 8) { const n = ri(2, 8); return { q: `两个相似三角形的相似比是 1 : ${n}，它们的面积比是 1 : ?`, ans: n * n, tip: '相似三角形面积比等于相似比的平方。', label: '相似三角形面积比' }; }
  const n = ri(6, 14); return { q: `√${n * n} + √${(n - 1) * (n - 1)}`, ans: n + n - 1, tip: '先分别求算术平方根，再相加。', label: '二次根式计算' };
}

function newRound(stage: string): SpeedQ[] {
  const out: SpeedQ[] = [];
  const seen = new Set<string>();
  let guard = 0;
  while (out.length < 10 && guard < 200) {
    guard += 1;
    const q = randomQ(stage);
    if (seen.has(q.q)) continue;
    seen.add(q.q); out.push(q);
  }
  return out;
}

function parseNum(s: string): number | null {
  const t = String(s || '').trim().replace(/\s+/g, '').replace(/[−–—]/g, '-').replace(/，/g, '').replace(/＝/g, '=');
  if (!t) return null;
  const frac = t.match(/^(-?\d+)\/(\d+)$/);
  if (frac) { const d = Number(frac[2]); return d === 0 ? null : Number(frac[1]) / d; }
  const v = Number(t);
  return Number.isFinite(v) ? v : null;
}

export default function FeihuaPage() {
  const nav = useNavigate();
  const toast = useToast();
  const { stage, stageLabel } = useAuth();
  const [questions, setQuestions] = useState<SpeedQ[]>(() => newRound(stage));
  const [idx, setIdx] = useState(0);
  const [input, setInput] = useState('');
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState<SpeedQ[]>([]);
  const [msg, setMsg] = useState<{ type: string; text: string } | null>(null);
  const [finished, setFinished] = useState(false);
  const [xp, setXp] = useState(0);
  const [busy, setBusy] = useState(false);
  const startRef = useRef(Date.now());
  const lockRef = useRef(false);

  const restart = useCallback(() => {
    setQuestions(newRound(stage)); setIdx(0); setInput(''); setScore(0); setCorrect(0); setWrong([]); setMsg(null); setFinished(false); setXp(0); startRef.current = Date.now(); lockRef.current = false;
  }, [stage]);

  const finish = useCallback(async (finalScore: number, finalCorrect: number, wrongList: SpeedQ[]) => {
    setFinished(true); setBusy(true);
    try {
      const res = await apiPost('/api/feihua/record', { char: '速算', score: finalScore, lines: finalCorrect, durationMs: Date.now() - startRef.current });
      setXp(res.xpEarned || 0); refreshShell();
      toast(`本局结束：答对 ${finalCorrect}/10 题，获得 ${res.xpEarned || 0} XP`, 'success');
    } catch (e: any) { toast(e.message || '记录失败'); }
    setBusy(false);
    if (wrongList.length) setWrong(wrongList);
  }, [toast]);

  const submit = () => {
    if (finished || busy || lockRef.current) return;
    const q = questions[idx];
    if (!q) return;
    const v = parseNum(input);
    if (v === null) { setMsg({ type: 'info', text: '请输入一个数（整数、小数或分数都可以），再按回车。' }); return; }
    const ok = Math.abs(v - q.ans) < 1e-6;
    const nextScore = score + (ok ? 10 : 0);
    const nextCorrect = correct + (ok ? 1 : 0);
    const nextWrong = ok ? wrong : [...wrong, q];
    setScore(nextScore); setCorrect(nextCorrect);
    if (!ok) setWrong(nextWrong);
    setMsg({ type: ok ? 'ok' : 'bad', text: ok ? `答对了！正确答案：${q.ans}` : `答错了：正确答案是 ${q.ans}。${q.tip}` });
    lockRef.current = true;
    window.setTimeout(() => {
      lockRef.current = false;
      if (idx + 1 < questions.length) { setIdx(idx + 1); setInput(''); setMsg(null); }
      else { void finish(nextScore, nextCorrect, nextWrong); }
    }, ok ? 450 : 1100);
  };

  const q = questions[idx];
  const elapsed = Math.max(0, Math.round((Date.now() - startRef.current) / 1000));

  return (
    <div>
      <PageHead
        title="速算闯关"
        sub="10 道口算/速算题，按你的学段自动出题：小初衔接练分数小数与图形，初一练有理数与方程，初二练二次根式、公式与勾股，初三练特殊角、韦达、二次函数与概率。不限时，但要尽量一次算对。"
        actions={<button className="btn btn-ghost btn-sm" onClick={() => nav('/recite')}><BookOpen size={15} /> 回公式馆</button>}
      />

      <div className="fh-hero">
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            <Badge tone="coral"><Calculator size={12} /> 速算闯关</Badge>
            <span className="badge badge-ink" style={{ background: 'rgba(255,255,255,.14)' }}>{stageLabel} 难度</span>
            <span className="badge badge-ink" style={{ background: 'rgba(255,255,255,.14)' }}>每局 10 题</span>
            <span className="badge badge-ink" style={{ background: 'rgba(255,255,255,.14)' }}>答对 1 题 +10 分</span>
          </div>
          <div className="fh-title">速算闯关 · 算得又快又准</div>
          <div className="fh-sub">输入答案后按回车提交；分数、小数都可以，例如 1/3 或 0.5。答错会给出正确答案与一句提醒。</div>
        </div>
      </div>

      <div className="fh-stage">
        <div className="fh-panel">
          {finished ? (
            <div>
              <div className="row between wrap" style={{ gap: 10 }}>
                <div className="fh-target">{correct}<small>/ 10 题答对 · 本局得分 {score}</small></div>
                <button className="btn btn-soft btn-sm" onClick={restart}><RotateCcw size={14} /> 再来一局</button>
              </div>
              <div className="fh-score-row">
                <div className="fh-score"><b>{correct}</b><span>答对题数</span></div>
                <div className="fh-score"><b>{score}</b><span>本局得分</span></div>
                <div className="fh-score"><b>{xp}</b><span>获得 XP</span></div>
                <div className="fh-score"><b>{wrong.length}</b><span>错题数</span></div>
              </div>
              {wrong.length > 0 ? (
                <div className="fh-lines mt-3">
                  <div className="strong" style={{ marginBottom: 6 }}><Lightbulb size={15} style={{ verticalAlign: -2 }} /> 错题回看</div>
                  {wrong.map((w) => <div key={w.q} className="fh-line"><b>{w.q}</b><span>答案：{w.ans} · {w.label} · {w.tip}</span></div>)}
                </div>
              ) : (
                <div className="fh-msg ok" style={{ marginTop: 14 }}>全对！10 道速算题全部一次算对，计算手感很稳。</div>
              )}
              <div className="row mt-3" style={{ gap: 8, flexWrap: 'wrap' }}>
                <button className="btn btn-primary" onClick={restart}><RotateCcw size={15} /> 再挑战一局</button>
                <button className="btn btn-soft" onClick={() => nav('/practice/set-daily')}>去每日一练 <ArrowRight size={14} /></button>
              </div>
            </div>
          ) : (
            <div>
              <div className="row between wrap" style={{ gap: 10 }}>
                <div className="fh-target">{idx + 1}<small> / {questions.length} · {q?.label}</small></div>
                <div className="row" style={{ gap: 8 }}>
                  <button className="btn btn-ghost btn-sm" onClick={restart}><RotateCcw size={14} /> 重开</button>
                </div>
              </div>
              <div className="fh-input-row" style={{ marginTop: 14 }}>
                <div className="input" style={{ display: 'flex', alignItems: 'center', fontFamily: 'var(--serif)', fontSize: 26, fontWeight: 700, minHeight: 56, flex: 1 }}>{q?.q}</div>
              </div>
              <div className="fh-input-row">
                <input className="input" style={{ fontSize: 20, fontWeight: 700, textAlign: 'center' }} placeholder="答案（整数 / 小数 / 分数）" value={input} disabled={finished} autoFocus
                  onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') submit(); }} />
                <button className="btn btn-primary" disabled={finished || busy} onClick={submit}><Send size={15} /> 提交</button>
              </div>
              {msg && <div className={`fh-msg ${msg.type}`}>{msg.text}</div>}
              <div className="fh-score-row">
                <div className="fh-score"><b>{score}</b><span>本局得分</span></div>
                <div className="fh-score"><b>{correct}/{idx + (msg && msg.type !== 'info' ? 1 : 0)}</b><span>已答对</span></div>
                <div className="fh-score"><b>{idx + 1}/{questions.length}</b><span>当前进度</span></div>
                <div className="fh-score"><b>{elapsed}s</b><span>已用时间</span></div>
              </div>
              <div className="curve-note" style={{ marginTop: 14 }}>
                <Lightbulb size={15} />
                <span>速算不是比谁快，而是把“符号、公式、特殊值”练成条件反射。做错的题回到公式馆找到对应公式卡，再记一遍。</span>
              </div>
            </div>
          )}
        </div>

        <div className="fh-panel">
          <div className="card-title"><Trophy size={17} /> 本局题目类型</div>
          <div className="card-sub">每局按你的学段（{stageLabel}）随机生成 10 题，覆盖不同知识点；同一天多练几局也不会重复被同一个类型卡住。</div>
          <div className="fh-lines mt-2">
            {questions.map((it, i) => (
              <div key={i} className="fh-line" style={{ opacity: i === idx && !finished ? 1 : 0.72 }}>
                <b>第 {i + 1} 题 · {it.label}</b>
                <span>{finished || i < idx ? `${it.q} → 答案：${it.ans}` : i === idx ? '正在作答…' : '未作答'}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
