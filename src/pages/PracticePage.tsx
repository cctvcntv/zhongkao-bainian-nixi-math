import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardCheck, ArrowRight, Sparkles, Trophy, ListChecks, CheckCircle2 } from 'lucide-react';
import { apiGet } from '../api';
import { Loading, PageHead, Badge } from '../components/ui';

export default function PracticePage() {
  const nav = useNavigate();
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState('');
  const [showOther, setShowOther] = useState(false);
  useEffect(() => { apiGet('/api/practice/sets').then(setData).catch((e) => setErr(e.message)); }, []);

  if (err) return <div className="card">加载失败：{err}</div>;
  if (!data) return <div className="card"><Loading text="正在整理题组…" /></div>;
  const sets = data.sets || [];
  const stage = data.stage || { label: '本学段', structureText: '' };
  const daily = sets.find((s: any) => s.id === 'set-daily');
  const others = sets.filter((s: any) => s.id !== 'set-daily' && s.forStage);
  const otherSets = sets.filter((s: any) => !s.forStage);

  return (
    <div>
      <PageHead
        title="每日一练"
        sub={`按${stage.label}${stage.bookLabel ? ` · ${stage.bookLabel}` : ''}进度组卷：只抽当前册次及以前学过的题，选择、填空、解答三种题型，提交后逐题判分并给出参考答案、解析与对应解题模板。每天先做「每日一练」，再按薄弱模块做专项。`}
        actions={<button className="btn btn-primary btn-sm" onClick={() => nav('/practice/set-daily')}><Sparkles size={15} /> 开始今日一练</button>}
      />

      {daily && (
        <div className="practice-card daily" style={{ cursor: 'pointer' }} onClick={() => nav('/practice/set-daily')}>
          <div className="pc-top">
            <span className="qa-icon" style={{ background: '#fbeae5', color: '#a32c20', width: 40, height: 40, borderRadius: 12, display: 'grid', placeItems: 'center' }}><ClipboardCheck size={18} /></span>
            <div className="grow">
              <div className="pc-title">{daily.title}<span className="small muted">（{stage.label}结构 · {daily.count} 题）</span> <Badge tone="coral">推荐</Badge></div>
              <div className="pc-desc">{daily.desc ? `${daily.desc}；` : ''}按当前册次每天轮换组卷（不超前），题型分布贴合{stage.label}：{stage.structureText}</div>
            </div>
            <button className="btn btn-primary btn-sm">开始 <ArrowRight size={14} /></button>
          </div>
          <div className="pc-foot">
            <span><ListChecks size={13} style={{ verticalAlign: -2 }} /> {daily.count} 题</span>
            <span>已练 {daily.attempts} 次</span>
            {daily.best !== null && <span className="pc-best"><Trophy size={13} style={{ verticalAlign: -2 }} /> 最好 {daily.best}%</span>}
            {daily.attempts > 0 && <span>上次 {String(daily.lastAt || '').slice(5, 16).replace('T', ' ')}</span>}
            {daily.attempts === 0 && <span className="muted">选择 / 填空 / 解答混合</span>}
          </div>
        </div>
      )}

      <div className="card-title mt-4" style={{ marginBottom: 10 }}>专项训练 <span className="small muted" style={{ fontWeight: 400 }}>· 本学段适用 {others.length} 组；配合「题型攻略」使用，哪里薄弱练哪里</span></div>
      <div className="practice-grid">
        {others.map((s: any) => (
          <button key={s.id} className="practice-card" onClick={() => nav(`/practice/${s.id}`)}>
            <div className="pc-top">
              <span className="pc-title">{s.title}</span>
              {s.ownerLabel && <Badge tone="coral">{s.ownerLabel}专属</Badge>}
              {s.best !== null && s.best >= 80 && <Badge tone="green"><CheckCircle2 size={11} /> 已稳</Badge>}
            </div>
            <div className="pc-desc">{s.desc}</div>
            <div className="pc-foot">
              <span><ListChecks size={13} style={{ verticalAlign: -2 }} /> {s.count} 题</span>
              <span>已练 {s.attempts} 次</span>
              {s.best !== null ? <span className="pc-best"><Trophy size={13} style={{ verticalAlign: -2 }} /> 最好 {s.best}%</span> : <span className="muted">尚未练习</span>}
            </div>
          </button>
        ))}
      </div>

      {otherSets.length > 0 && (
        <>
          <div className="row mt-3" style={{ justifyContent: 'center' }}>
            <button className="btn btn-ghost btn-sm" onClick={() => setShowOther((v) => !v)}>{showOther ? '收起未解锁专项' : `尚未解锁的专项（${otherSets.length} 组，切换学段或册次后可练）`}</button>
          </div>
          {showOther && (
            <div className="practice-grid mt-2">
              {otherSets.map((s: any) => (
                <button key={s.id} className="practice-card" style={{ opacity: .72 }} onClick={() => nav(`/practice/${s.id}`)}>
                  <div className="pc-top"><span className="pc-title">{s.title}</span><Badge tone="violet">{s.lockNote || '未解锁'}</Badge></div>
                  <div className="pc-desc">{s.desc}</div>
                  <div className="pc-foot"><span><ListChecks size={13} style={{ verticalAlign: -2 }} /> {s.count} 题</span><span className="muted">按教材进度尚未解锁，可在设置切换</span></div>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      <div className="card card-soft mt-4" style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
        <ClipboardCheck size={17} style={{ color: 'var(--teal)', marginTop: 3, flex: 'none' }} />
        <div className="small" style={{ lineHeight: 1.8, color: 'var(--ink-2)' }}>
          <b>练题建议：</b>选择题先自己算再选；填空题动笔算清再填，注意单位和符号；解答题先写完整步骤再看参考答案，对照自评。做完后对错题点「AI 讲解」，让它把这类题的模板讲透，再回到「题型攻略」复盘。
        </div>
      </div>
    </div>
  );
}
