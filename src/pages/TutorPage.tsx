import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Sparkles, Send, Square, RotateCcw, Feather, BarChart3, MessageSquare, KeyRound, ShieldCheck, Trash2, Loader2 } from 'lucide-react';
import { apiGet, apiStream } from '../api';
import { PageHead, Badge } from '../components/ui';
import Markdown from '../components/Markdown';

const SUGGESTIONS = [
  '二次函数 y=x²-4x+3 的顶点和最小值怎么求？',
  '全等三角形有哪几种判定方法？SSA 为什么不行？',
  '解分式方程为什么必须检验？增根是怎么回事？',
  '一次函数 y=kx+b 中 k 和 b 分别决定什么？',
  '压轴题遇到抛物线上的动点面积最值，怎么列函数？',
];
const TABS = [
  { id: 'chat', label: 'AI 助教答疑', icon: MessageSquare },
  { id: 'essay', label: '解答点评', icon: Feather },
  { id: 'report', label: '学情建议', icon: BarChart3 },
];

export default function TutorPage() {
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const initialTab = ['chat', 'essay', 'report'].includes(String(sp.get('tab'))) ? String(sp.get('tab')) : 'chat';
  const [tab, setTab] = useState(initialTab);
  const [licenseActive, setLicenseActive] = useState<boolean | null>(null);

  // 对话
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; content: string }[]>([]);
  const [input, setInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [chatErr, setChatErr] = useState('');
  const chatAbort = useRef<AbortController | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // 作文点评
  const [essay, setEssay] = useState('');
  const [promptText, setPromptText] = useState('');
  const [review, setReview] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewErr, setReviewErr] = useState('');
  const reviewAbort = useRef<AbortController | null>(null);

  // 学情建议
  const [advice, setAdvice] = useState('');
  const [adviceBusy, setAdviceBusy] = useState(false);
  const [adviceErr, setAdviceErr] = useState('');
  const adviceAbort = useRef<AbortController | null>(null);

  useEffect(() => { apiGet('/api/settings').then((d) => setLicenseActive(!!d.license?.active)).catch(() => setLicenseActive(false)); }, []);
  useEffect(() => {
    if (initialTab === 'essay') {
      try {
        const raw = localStorage.getItem('essayDraft');
        if (raw) { const j = JSON.parse(raw); if (j.text) { setEssay(j.text); setPromptText(j.promptText || ''); } localStorage.removeItem('essayDraft'); }
      } catch { /* ignore */ }
    }
  }, [initialTab]);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, chatBusy]);

  const switchTab = (t: string) => { setTab(t); const next = new URLSearchParams(sp); next.set('tab', t); setSp(next, { replace: true }); };

  const sendChat = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || chatBusy) return;
    const next = [...messages, { role: 'user' as const, content }];
    setMessages([...next, { role: 'assistant', content: '' }]);
    setInput(''); setChatErr(''); setChatBusy(true);
    chatAbort.current?.abort();
    const ctrl = new AbortController(); chatAbort.current = ctrl;
    let acc = '';
    await apiStream('/api/ai/chat', { messages: next.slice(-12) }, {
      onDelta: (d) => { acc += d; setMessages((m) => { const c = [...m]; c[c.length - 1] = { role: 'assistant', content: acc }; return c; }); },
      onError: (msg) => { setChatErr(msg || 'AI 暂时没有回应'); },
    }, ctrl.signal);
    setChatBusy(false);
  };

  const runReview = async () => {
    if (essay.trim().length < 20) { setReviewErr('请先把解答过程粘贴或输入进来（至少 20 字）'); return; }
    setReview(''); setReviewErr(''); setReviewBusy(true);
    reviewAbort.current?.abort();
    const ctrl = new AbortController(); reviewAbort.current = ctrl;
    let acc = '';
    await apiStream('/api/ai/essay', { essay, promptText }, {
      onDelta: (d) => { acc += d; setReview(acc); },
      onError: (msg) => { setReviewErr(msg || 'AI 暂时没有回应'); },
    }, ctrl.signal);
    setReviewBusy(false);
  };

  const runAdvice = async () => {
    setAdvice(''); setAdviceErr(''); setAdviceBusy(true);
    adviceAbort.current?.abort();
    const ctrl = new AbortController(); adviceAbort.current = ctrl;
    let acc = '';
    await apiStream('/api/ai/explain', { kind: 'report' }, {
      onDelta: (d) => { acc += d; setAdvice(acc); },
      onError: (msg) => { setAdviceErr(msg || 'AI 暂时没有回应'); },
    }, ctrl.signal);
    setAdviceBusy(false);
  };

  return (
    <div>
      <PageHead
        title="AI 助学"
        sub="由 DeepSeek 驱动的中考数学助教：答疑解惑、题目讲解、公式助记、解答规范点评与学情建议。AI 用于启发思路与即时反馈，关键公式与结论请回到课本核对。"
        actions={licenseActive === false ? <button className="btn btn-primary btn-sm" onClick={() => nav('/settings')}><KeyRound size={14} /> 去设置开启 AI</button> : <Badge tone="green"><ShieldCheck size={12} /> AI 已授权</Badge>}
      />

      {licenseActive === false && (
        <div className="card card-soft" style={{ marginBottom: 14, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <KeyRound size={17} style={{ color: 'var(--coral)' }} />
          <span className="small" style={{ color: 'var(--ink-2)', flex: 1, minWidth: 240 }}>当前未输入系统注册码，AI 功能暂不可用；基础学习功能（公式卡、精讲、攻略、规范解答、练题、速算闯关）不受影响。</span>
          <button className="btn btn-primary btn-sm" onClick={() => nav('/settings')}>去「设置」输入注册码</button>
        </div>
      )}

      <div className="chip-tabs">
        {TABS.map((t) => (
          <button key={t.id} className={`chip-tab ${tab === t.id ? 'active' : ''}`} onClick={() => switchTab(t.id)}><t.icon size={14} style={{ verticalAlign: -2, marginRight: 4 }} />{t.label}</button>
        ))}
      </div>

      {tab === 'chat' && (
        <div className="tutor-grid">
          <div className="chat-box">
            <div className="chat-head">
              <div className="ai-orb"><Sparkles size={16} /></div>
              <div className="grow"><div className="strong">数学 AI 助教</div><div className="tiny muted">讲解数与式、方程、函数、几何、统计概率与压轴题；不直接代做，先启发再给方法</div></div>
              {messages.length > 0 && <button className="btn btn-ghost btn-sm" onClick={() => { chatAbort.current?.abort(); setMessages([]); setChatErr(''); }}><Trash2 size={13} /> 清空</button>}
            </div>
            <div className="chat-body">
              {messages.length === 0 && (
                <div className="empty" style={{ padding: '24px 8px' }}>
                  <div className="empty-art">数</div>
                  <div className="empty-title">问点什么？</div>
                  <div className="empty-desc">可以问一道题、一个公式、一个几何模型，或者让 AI 帮你梳理某类题的解题思路。它会先给方法，再给过程。</div>
                </div>
              )}
              {messages.map((m, i) => (
                <div key={i} className={`chat-msg ${m.role === 'user' ? 'user' : 'ai'}`}>
                  <div className="bubble">
                    {m.role === 'user' ? m.content : (m.content ? <Markdown>{m.content}</Markdown> : (chatBusy && i === messages.length - 1 ? <span className="ai-thinking"><Loader2 size={15} className="spin" /> 正在组织回答…</span> : null))}
                  </div>
                </div>
              ))}
              {chatErr && !messages[messages.length - 1]?.content && (
                <div className="ai-error">
                  <div>{chatErr}</div>
                  <div className="row mt-2" style={{ gap: 8, flexWrap: 'wrap' }}>
                    <button className="btn btn-primary btn-sm" onClick={() => nav('/settings')}><KeyRound size={14} /> 去设置输入注册码</button>
                    <button className="btn btn-soft btn-sm" onClick={runAdvice}>重试</button>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
            <div className="chat-foot">
              <textarea className="input" rows={1} placeholder="输入你的问题，Enter 发送，Shift+Enter 换行…" value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(); } }} />
              {chatBusy ? <button className="btn btn-ghost" onClick={() => { chatAbort.current?.abort(); setChatBusy(false); }}><Square size={15} /></button> : <button className="btn btn-primary" disabled={!input.trim()} onClick={() => sendChat()}><Send size={15} /> 发送</button>}
            </div>
          </div>
          <div className="grid" style={{ gap: 14 }}>
            <div className="card">
              <div className="card-title" style={{ fontSize: 15 }}><Sparkles size={16} /> 试试这样问</div>
              <div className="ai-suggest" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                {SUGGESTIONS.map((s) => <button key={s} style={{ textAlign: 'left' }} onClick={() => sendChat(s)}>{s}</button>)}
              </div>
            </div>
            <div className="card card-soft">
              <div className="card-title" style={{ fontSize: 14 }}>使用建议</div>
              <div className="small muted" style={{ marginTop: 6, lineHeight: 1.8 }}>① 先自己动笔写步骤，再让 AI 点评，收获最大；② 公式条件与结论请回到课本核对，AI 也可能出错；③ 讲题时让它“说清每一步为什么”，而不是只给答案。</div>
            </div>
          </div>
        </div>
      )}

      {tab === 'essay' && (
        <div className="two-col" style={{ gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)' }}>
          <div className="essay-review-box">
            <div className="card-title"><Feather size={17} /> 粘贴你的解答过程</div>
            <div className="card-sub">按中考评分标准点评：总体评价（12 分制区间）、做得好的地方、扣分点、规范写法示范、下一步任务。</div>
            <input className="input mt-2" placeholder="题目 / 任务（选填，如：九上 · 二次函数与面积最值）" value={promptText} onChange={(e) => setPromptText(e.target.value)} />
            <textarea className="input" placeholder="把你的完整解答过程粘贴到这里（含设、列、解、验、答）…" value={essay} onChange={(e) => setEssay(e.target.value)} />
            <div className="row between wrap mt-2" style={{ gap: 8 }}>
              <span className="small muted">已输入 {essay.replace(/\s/g, '').length} 字</span>
              <div className="row" style={{ gap: 8 }}>
                {reviewBusy && <button className="btn btn-ghost btn-sm" onClick={() => { reviewAbort.current?.abort(); setReviewBusy(false); }}><Square size={13} /> 停止</button>}
                <button className="btn btn-primary" disabled={reviewBusy || essay.trim().length < 20} onClick={runReview}>{reviewBusy ? '正在阅卷…' : '开始点评'} <Sparkles size={15} /></button>
              </div>
            </div>
            {reviewErr && !review && (
              <div className="ai-error mt-2"><div>{reviewErr}</div><div className="row mt-2" style={{ gap: 8 }}><button className="btn btn-primary btn-sm" onClick={() => nav('/settings')}><KeyRound size={14} /> 去设置输入注册码</button><button className="btn btn-soft btn-sm" onClick={runReview}><RotateCcw size={14} /> 重试</button></div></div>
            )}
          </div>
          <div className="card" style={{ minHeight: 360 }}>
            <div className="card-title"><Sparkles size={17} /> AI 点评结果</div>
            <div className="card-sub">点评是“教练视角”的建议，不能替代老师的当面批改；升格示范请自己再改一遍。</div>
            {!review && !reviewBusy && <div className="small muted mt-3">左侧粘贴解答过程后点击「开始点评」，结果会在这里逐字出现。</div>}
            {reviewBusy && !review && <div className="ai-thinking mt-3"><Loader2 size={16} className="spin" /> 正在通读全文，按评分标准组织点评…</div>}
            {review && <div className="mt-2"><Markdown>{review}</Markdown></div>}
          </div>
        </div>
      )}

      {tab === 'report' && (
        <div className="two-col" style={{ gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)' }}>
          <div className="card">
            <div className="card-title"><BarChart3 size={17} /> AI 学情诊断</div>
            <div className="card-sub">读取本系统真实学习记录（公式卡、精讲、练习、保持率、六维能力），生成一句话诊断、未来 7 天安排与避坑提醒。</div>
            <div className="row mt-3" style={{ gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-primary" disabled={adviceBusy} onClick={runAdvice}>{adviceBusy ? '正在分析…' : '生成 AI 学情建议'} <Sparkles size={15} /></button>
              {adviceBusy && <button className="btn btn-ghost" onClick={() => { adviceAbort.current?.abort(); setAdviceBusy(false); }}><Square size={14} /> 停止</button>}
              {advice && !adviceBusy && <button className="btn btn-soft" onClick={runAdvice}><RotateCcw size={14} /> 重新生成</button>}
            </div>
            {adviceErr && !advice && (
              <div className="ai-error mt-3"><div>{adviceErr}</div><div className="row mt-2" style={{ gap: 8 }}><button className="btn btn-primary btn-sm" onClick={() => nav('/settings')}><KeyRound size={14} /> 去设置输入注册码</button><button className="btn btn-soft btn-sm" onClick={runAdvice}><RotateCcw size={14} /> 重试</button></div></div>
            )}
            {!advice && !adviceBusy && <div className="small muted mt-3">建议先去背几条、读一篇、练一组，数据越丰富，诊断越具体。</div>}
            {adviceBusy && !advice && <div className="ai-thinking mt-3"><Loader2 size={16} className="spin" /> 正在读取学习记录，分析短板与节奏…</div>}
            {advice && <div className="mt-3"><Markdown>{advice}</Markdown></div>}
          </div>
          <div className="card card-soft">
            <div className="card-title" style={{ fontSize: 15 }}>AI 能读到哪些数据？</div>
            <div className="small muted" style={{ marginTop: 8, lineHeight: 1.9 }}>
              · 距中考天数、目标分数、系统预估分<br />
              · 已掌握 / 追踪 / 到期条目数，平均记忆保持率<br />
              · 连续学习天数、精讲 / 练习 / 压轴拆解次数<br />
              · 最薄弱模块与薄弱公式卡<br />
              · 六维能力（数与式 / 方程与不等式 / 函数 / 图形与几何 / 统计与概率 / 综合与实践）<br />
              · 数与式 / 方程 / 函数 / 图形 / 统计 / 综合专项正确率
            </div>
            <div className="small muted mt-3">以上数据只在本机发送给你授权的 DeepSeek 接口用于本次生成，不会上传到其他服务器。</div>
            <button className="btn btn-soft btn-sm mt-3" onClick={() => nav('/report')}>看完整学情报告 <Sparkles size={14} /></button>
          </div>
        </div>
      )}
    </div>
  );
}
