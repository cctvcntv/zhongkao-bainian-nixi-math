import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Sparkles, Volume2, Eye, Image, BookOpen, Repeat2, Target, AlertTriangle, Play } from 'lucide-react';
import { apiGet, speakText } from '../api';
import { Loading, Badge, PageHead, useToast } from '../components/ui';
import ReciteArt from '../components/ReciteArt';
import AiExplainModal from '../components/AiExplainModal';

const KIND_LABEL: Record<string, string> = { gongshi: '公式定理', gainian: '概念定义', jielun: '常用结论', moxing: '几何模型', yicuo: '易错陷阱', sixiang: '思想方法', fangfa: '解题方法', yingyong: '应用模型', jisuan: '速算技巧', shihua: '数学史话' };

export default function ReciteDetailPage() {
  const nav = useNavigate();
  const { id } = useParams();
  const toast = useToast();
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState('');
  const [showAnswer, setShowAnswer] = useState(true);
  const [aiOpen, setAiOpen] = useState(false);

  const load = useCallback(() => { apiGet(`/api/recite/${encodeURIComponent(String(id))}`).then(setData).catch((e) => setErr(e.message)); }, [id]);
  useEffect(() => { load(); }, [load]);

  if (err) return <div className="card">加载失败：{err} <button className="btn btn-soft btn-sm" onClick={() => nav('/recite')}>返回公式馆</button></div>;
  if (!data) return <div className="card"><Loading text="正在展开这张公式卡…" /></div>;
  const { item, memory } = data;
  const glyph = String(item.front || item.title || '').slice(0, 1);

  return (
    <div>
      <PageHead
        title="公式卡"
        sub={`${KIND_LABEL[item.kind] || item.kind} · ${item.source} · 中考频度 ${item.frequency || 1}/5`}
        actions={<button className="btn btn-ghost btn-sm" onClick={() => nav('/recite')}><ArrowLeft size={15} /> 公式馆</button>}
      />

      <div className="rd-hero">
        <div className="rd-hero-art">
          <ReciteArt scene={item.scene} palette={item.palette} caption={item.caption} glyph={glyph} rounded={false} />
        </div>
        <div className="rd-hero-body">
          <div className="rd-kind-row">
            <Badge tone="coral">{KIND_LABEL[item.kind] || item.kind}</Badge>
            <Badge tone="violet">{item.tags?.[0] || '公式'}</Badge>
            {memory ? <Badge tone={memory.retrievability < 0.8 ? 'red' : 'green'}>保持率 {Math.round((memory.retrievability || 0) * 100)}%</Badge> : <Badge tone="amber">还没学过</Badge>}
          </div>
          <div className="rd-title">{item.title}</div>
          <div className="rd-front">{item.front}</div>
          <div className="rd-core">记忆核心：{item.core}</div>
          <div className="rd-prompt"><b>回忆提示：</b>{item.prompt}</div>

          <div className="row between" style={{ marginTop: 14 }}>
            <div className="rd-answer-label" style={{ marginTop: 0 }}>参考答案 / 完整内容</div>
            <button className="btn btn-ghost btn-sm" onClick={() => setShowAnswer((v) => !v)}><Eye size={14} /> {showAnswer ? '遮住答案' : '显示答案'}</button>
          </div>
          {showAnswer && <div className="rd-answer">{item.answer}</div>}

          {(item.traps || []).length > 0 && (
            <div className="trap-chips">
              <span className="tiny" style={{ color: 'rgba(248,244,236,.55)', alignSelf: 'center' }}><AlertTriangle size={12} style={{ verticalAlign: -2 }} /> 易错点 / 易混点：</span>
              {item.traps.map((t: string) => <span key={t} className="trap-chip">{t}</span>)}
            </div>
          )}

          <div className="rd-actions">
            <button className="btn btn-light" onClick={() => nav('/study?mode=mixed')}><Play size={15} /> 去公式训练</button>
            <button className="btn btn-outline-light" onClick={() => { const ok = speakText(`${item.front}。${item.zh || ''}`); if (!ok) toast('当前浏览器不支持语音朗读'); }}><Volume2 size={15} /> 朗读</button>
            <button className="btn btn-outline-light" onClick={() => setAiOpen(true)}><Sparkles size={15} /> AI 助记</button>
          </div>

          {memory && (
            <div className="study-mem-chip" style={{ marginTop: 14 }}>
              <span>稳定性 <b>{memory.stability}</b> 天</span>
              <span>难度 <b>{memory.difficulty}</b></span>
              <span>复习 <b>{memory.reps}</b> 次</span>
              <span>遗忘 <b>{memory.lapses}</b> 次</span>
              <span>下次复习 <b>{memory.intervalLabel}</b>后</span>
            </div>
          )}
        </div>
      </div>

      <div className="card mt-4">
        <div className="card-title"><Sparkles size={17} /> 四个记忆钩子 <span className="small muted" style={{ fontWeight: 400 }}>· 先看画面，再读来龙去脉，用口诀收口，最后记考点</span></div>
        <div className="hook-grid">
          <div className="hook-card hook-image">
            <div className="hook-card-head"><span className="hk-ico"><Image size={15} /></span> 画面钩子</div>
            <p>{item.hooks?.image}</p>
          </div>
          <div className="hook-card hook-story">
            <div className="hook-card-head"><span className="hk-ico"><BookOpen size={15} /></span> 来龙去脉钩子</div>
            <p>{item.hooks?.story}</p>
          </div>
          <div className="hook-card hook-rhyme">
            <div className="hook-card-head"><span className="hk-ico"><Repeat2 size={15} /></span> 口诀 / 串联钩子</div>
            <p>{item.hooks?.rhyme}</p>
          </div>
          <div className="hook-card hook-exam">
            <div className="hook-card-head"><span className="hk-ico"><Target size={15} /></span> 考点与易错</div>
            <p>{item.hooks?.exam}</p>
          </div>
        </div>
      </div>

      <div className="card card-soft mt-4">
        <div className="row between wrap" style={{ gap: 10 }}>
          <div className="small muted">看懂不等于记住：合上答案，用“回忆—评分”把这条公式送进长期记忆。</div>
          <button className="btn btn-primary btn-sm" onClick={() => nav('/study?mode=mixed')}>开始图景记公式 <Play size={14} /></button>
        </div>
      </div>

      <AiExplainModal
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        title={`AI 助记 · ${item.title}`}
        intro="AI 会给出更鲜活的画面联想、推导与易错点提醒；请以课本与公式条件为准。"
        body={{ kind: 'recite', itemId: item.id, kindLabel: KIND_LABEL[item.kind] || item.kind }}
      />
    </div>
  );
}
