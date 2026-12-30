import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass, ArrowRight, CheckCircle2, BookOpen, Lightbulb } from 'lucide-react';
import { apiGet } from '../api';
import { Loading, PageHead, Badge } from '../components/ui';

export default function PlaybookPage() {
  const nav = useNavigate();
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState('');
  const [showOther, setShowOther] = useState(false);
  useEffect(() => { apiGet('/api/playbooks').then(setData).catch((e) => setErr(e.message)); }, []);

  if (err) return <div className="card">加载失败：{err}</div>;
  if (!data) return <div className="card"><Loading text="正在整理题型攻略…" /></div>;
  const all = data.playbooks || [];
  const list = showOther ? all : all.filter((p: any) => p.forStage);
  const otherCount = all.filter((p: any) => !p.forStage).length;
  const stageLabel = data.stage?.label || '本学段';

  return (
    <div>
      <PageHead
        title="题型攻略"
        sub={`按${stageLabel}与教材册次整理的题型攻略：出题规律、可直接照做的解题模板、易错点、记忆口诀与随堂小例题。只显示当前册次及以前学过的专题。`}
        actions={<button className="btn btn-primary btn-sm" onClick={() => nav('/practice')}>去专项训练 <ArrowRight size={14} /></button>}
      />

      <div className="card card-soft" style={{ display: 'flex', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div className="qa-icon" style={{ background: '#eaecfa', color: '#4659a8', width: 40, height: 40, borderRadius: 12, display: 'grid', placeItems: 'center', flex: 'none' }}><Lightbulb size={18} /></div>
        <div className="grow" style={{ minWidth: 240 }}>
          <div className="strong">怎么用这份攻略</div>
          <div className="small muted" style={{ marginTop: 3, lineHeight: 1.75 }}>① 先读「出题规律」，知道命题人想考什么；② 背下「答题模板」的步骤与句式，答题时先套框架再填文本；③ 看「易错点」避免踩坑；④ 做「随堂小例题」检验；⑤ 到「每日一练」或对应专项练习，直到正确率稳定。</div>
        </div>
      </div>

      <div className="pb-grid mt-4">
        {list.map((p: any) => (
          <button key={p.id} className="pb-card" onClick={() => nav(`/playbook/${p.id}`)}>
            <div className="pb-card-top">
              <span className="pb-order">{p.order}</span>
              <span className="pb-section">{p.section}</span>
              <Badge tone="amber">{p.badge}</Badge>
              {p.isCommon ? null : <Badge tone={p.forStage ? 'coral' : 'violet'}>{p.forStage ? '本学段专属' : `${p.ownerLabel}专属`}</Badge>}
              {p.viewed ? <span style={{ marginLeft: 'auto' }}><Badge tone="green"><CheckCircle2 size={11} /> 已读</Badge></span> : <Badge>未读</Badge>}
            </div>
            <div className="pb-title">{p.title}</div>
            <div className="pb-summary">{p.summary}</div>
            <div className="pb-abilities">{(p.abilities || []).map((a: string) => <Badge key={a} tone="violet">{a}</Badge>)}</div>
            <div className="pb-mnemonic"><b>口诀：</b>{p.mnemonic}</div>
            <div className="pb-card-foot">
              <span><BookOpen size={12} style={{ verticalAlign: -1 }} /> {p.genre}</span>
              <span>{p.drillCount > 0 ? `配套 ${p.drillCount} 道专项题` : '含随堂例题'} <ArrowRight size={13} style={{ verticalAlign: -2 }} /></span>
            </div>
          </button>
        ))}
      </div>

      {otherCount > 0 && (
        <div className="row mt-3" style={{ justifyContent: 'center' }}>
          <button className="btn btn-ghost btn-sm" onClick={() => setShowOther((v) => !v)}>{showOther ? '只看本学段适用' : `查看其他学段专属攻略（${otherCount} 个）`}</button>
        </div>
      )}

      <div className="card mt-4" style={{ textAlign: 'center', padding: '18px 20px' }}>
        <Compass size={18} style={{ color: 'var(--coral)', verticalAlign: -3 }} />
        <span className="small muted" style={{ marginLeft: 6 }}>答题模板不是死套：先理解“为什么这样答”，再在真题与专项里反复用，直到成为自己的思路。</span>
      </div>
    </div>
  );
}
