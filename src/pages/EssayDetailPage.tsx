import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Layers, Sparkles, GraduationCap, Lightbulb, ArrowRight, PenLine, Save, Feather } from 'lucide-react';
import { apiGet, apiPost, refreshShell } from '../api';
import { Loading, Badge, PageHead, useToast } from '../components/ui';

function renderWithHighlights(text: string, quotes: string[]) {
  const marks = (quotes || []).filter(Boolean);
  if (!marks.length) return text;
  const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(${marks.map(escape).join('|')})`, 'g');
  const parts = text.split(re);
  return parts.map((p, i) => (marks.includes(p) ? <mark key={i} className="essay-hl">{p}</mark> : <span key={i}>{p}</span>));
}

export default function EssayDetailPage() {
  const nav = useNavigate();
  const { id } = useParams();
  const toast = useToast();
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState('');
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { apiGet(`/api/essays/samples/${encodeURIComponent(String(id))}`).then(setData).catch((e) => setErr(e.message)); }, [id]);

  if (err) return <div className="card">加载失败：{err} <button className="btn btn-soft btn-sm" onClick={() => nav('/essay')}>返回压轴题工坊</button></div>;
  if (!data) return <div className="card"><Loading text="正在展开规范解答…" /></div>;
  const { sample: s, prompt, attempts } = data;
  const paras = String(s.essay || '').split(/\n+/).filter(Boolean);
  const quotes = (s.highlights || []).map((h: any) => h.quote);

  const saveDraft = async (goAi: boolean) => {
    if (draft.trim().length < 20) { toast('先写一段（至少 20 字）再保存或点评', 'info'); return; }
    setBusy(true);
    try {
      await apiPost(`/api/essays/samples/${s.id}/attempt`, { content: draft });
      refreshShell();
      toast('已保存这次规范解答重做，+10 XP', 'success');
      if (goAi) {
        try { localStorage.setItem('essayDraft', JSON.stringify({ text: draft, promptText: `${s.promptLabel} · ${s.title}` })); } catch { /* ignore */ }
        nav('/tutor?tab=essay');
      }
    } catch (e: any) { toast(e.message || '保存失败'); }
    setBusy(false);
  };

  return (
    <div>
      <PageHead
        title="规范解答拆解"
        sub={`${s.promptLabel} · 原创规范解答（非考场原文，供学习步骤、格式与关键表述）`}
        actions={<button className="btn btn-ghost btn-sm" onClick={() => nav('/essay')}><ArrowLeft size={15} /> 压轴题工坊</button>}
      />

      <div className="sample-layout">
        <div>
          <div className="card essay-paper">
            <div className="essay-paper-title">{s.title}</div>
            <div className="essay-paper-meta">{s.promptLabel} · {s.theme} · {s.score}</div>
            <div className="essay-paper-body">
              {paras.map((p: string, i: number) => (
                <p key={i}>{renderWithHighlights(p, quotes)}</p>
              ))}
            </div>
            <div className="row between wrap mt-3" style={{ gap: 10 }}>
              <span className="small muted">约 {String(s.essay || '').replace(/\s/g, '').length} 字 · {paras.length} 个步骤</span>
              <span className="small muted"><Sparkles size={12} style={{ verticalAlign: -1 }} /> 黄色高亮为关键步骤</span>
            </div>
          </div>

          {prompt && (
            <div className="card mt-4">
              <div className="card-title"><PenLine size={17} /> 题目回顾</div>
              <div className="row mt-2" style={{ gap: 8, flexWrap: 'wrap' }}><span className="prompt-year">{prompt.year}</span><span className="prompt-paper">{prompt.paper}</span><Badge tone="violet">{prompt.title}</Badge></div>
              <div className="prompt-material">{prompt.material}</div>
              <div className="prompt-req">设问：{prompt.requirement}</div>
              <div className="row mt-2" style={{ gap: 6, flexWrap: 'wrap' }}>
                {(prompt.keyPoints || []).map((k: string) => <Badge key={k} tone="amber">{k}</Badge>)}
              </div>
            </div>
          )}

          <div className="card mt-4">
            <div className="card-title"><Feather size={17} /> 独立重做一遍 · 用输出检验输入</div>
            <div className="card-sub">合上上面的规范解答，自己从头写一遍（设、列、解、验、答；几何题写依据，压轴题写分类），写完可交给 AI 点评规范。</div>
            <textarea className="input mt-2" style={{ minHeight: 150, fontFamily: 'var(--serif)', fontSize: 14.5, lineHeight: 1.9 }} placeholder="在这里写下你的完整解答过程……（建议 150–400 字）" value={draft} onChange={(e) => setDraft(e.target.value)} />
            <div className="row between wrap mt-2" style={{ gap: 8 }}>
              <span className="small muted">已写 {draft.replace(/\s/g, '').length} 字{(attempts || []).length > 0 ? ` · 已保存 ${attempts.length} 次` : ''}</span>
              <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                <button className="btn btn-soft btn-sm" disabled={busy} onClick={() => saveDraft(false)}><Save size={14} /> 保存重做</button>
                <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => saveDraft(true)}><Sparkles size={14} /> 保存并去 AI 点评 <ArrowRight size={14} /></button>
              </div>
            </div>
          </div>
        </div>

        <div className="essay-side">
          <div className="card">
            <div className="card-title" style={{ fontSize: 15 }}><Layers size={16} /> 步骤拆解</div>
            <div className="structure-list">
              {(s.structure || []).map((st: any, i: number) => (
                <div key={i} className="structure-item">
                  <span className="structure-part">{st.part}</span>
                  <div><b>{st.label}</b><span>{st.text}</span></div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-title" style={{ fontSize: 15 }}><Sparkles size={16} /> 关键步骤</div>
            <div className="grid mt-2" style={{ gap: 9 }}>
              {(s.highlights || []).map((h: any, i: number) => (
                <div key={i} className="highlight-card"><q>{h.quote}</q><p>{h.why}</p></div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-title" style={{ fontSize: 15 }}><GraduationCap size={16} /> 阅卷点评</div>
            <div className="comment-box mt-2">{s.comment}</div>
            <div className="mt-2">
              <div className="strong" style={{ fontSize: 13 }}><Lightbulb size={14} style={{ verticalAlign: -2 }} /> 可借鉴</div>
              <div className="row mt-1" style={{ gap: 6, flexWrap: 'wrap' }}>
                {(s.learn || []).map((l: string) => <Badge key={l} tone="green">{l}</Badge>)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
