import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Feather, Compass, ArrowRight, Target, Layers, AlertTriangle, BookOpen, ChevronDown, ChevronUp } from 'lucide-react';
import { apiGet } from '../api';
import { Loading, PageHead, Badge } from '../components/ui';

export default function EssayPage() {
  const nav = useNavigate();
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState<'samples' | 'prompts'>('samples');
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [err, setErr] = useState('');
  useEffect(() => { apiGet('/api/essays').then(setData).catch((e) => setErr(e.message)); }, []);

  if (err) return <div className="card">加载失败：{err}</div>;
  if (!data) return <div className="card"><Loading text="正在取出规范解答与典型题型…" /></div>;

  return (
    <div>
      <PageHead
        title="压轴题工坊"
        sub="一边读规范解答（分步拆解 + 关键步骤 + 阅卷点评），一边看典型题型（解题方向 + 步骤模板 + 易错提醒）。自己重做的过程还可以交给 AI 点评规范。"
        actions={<button className="btn btn-soft btn-sm" onClick={() => nav('/tutor')}><Feather size={15} /> 去 AI 解答点评</button>}
      />

      <div className="chip-tabs">
        <button className={`chip-tab ${tab === 'samples' ? 'active' : ''}`} onClick={() => setTab('samples')}>规范解答 {data.samples?.length || 0} 篇</button>
        <button className={`chip-tab ${tab === 'prompts' ? 'active' : ''}`} onClick={() => setTab('prompts')}>典型题型 {data.prompts?.length || 0} 题</button>
      </div>

      {tab === 'samples' ? (
        <div className="essay-grid">
          {(data.samples || []).map((s: any) => (
            <button key={s.id} className="essay-card" onClick={() => nav(`/essay/${s.id}`)}>
              <div className="ec-label"><Badge tone="coral">原创规范解答</Badge><span>{s.promptLabel}</span></div>
              <div className="ec-title">{s.title}</div>
              <div className="ec-theme">题型：{s.theme}</div>
              <div className="ec-score">{s.score}</div>
              <div className="ec-foot">
                <span>{s.words} 字 · {s.paragraphCount} 个步骤{s.attempts > 0 ? ` · 已学习 ${s.attempts} 次` : ''}</span>
                <span>看拆解 <ArrowRight size={13} style={{ verticalAlign: -2 }} /></span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div>
          <div className="card card-soft" style={{ marginBottom: 14, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <Target size={17} style={{ color: 'var(--coral)', marginTop: 3, flex: 'none' }} />
            <div className="small" style={{ lineHeight: 1.8, color: 'var(--ink-2)' }}>
              <b>解题三步：</b>① 圈条件与所求（已知什么、要求什么、有没有单位或范围限制）；② 找等量关系或辅助线（方程、函数、全等、相似、面积）；③ 写规范步骤并检验（设、列、解、验、答；几何题写依据；压轴题分类讨论）。
            </div>
          </div>
          {(data.prompts || []).map((p: any) => {
            const isOpen = !!open[p.id];
            return (
              <div key={p.id} className="prompt-card">
                <div className="prompt-head">
                  <span className="prompt-year">{p.year}</span>
                  <span className="prompt-paper">{p.paper}</span>
                  <Badge tone="violet">{p.title}</Badge>
                </div>
                <div className="prompt-title">{p.title}</div>
                <div className="prompt-material">{p.material}</div>
                <div className="prompt-req">要求：{p.requirement}</div>
                <div className="row mt-2" style={{ gap: 6, flexWrap: 'wrap' }}>
                  {(p.keyPoints || []).map((k: string) => <Badge key={k} tone="amber"><Target size={11} /> {k}</Badge>)}
                </div>

                <div className="pb-sec">
                  <div className="card-title" style={{ fontSize: 14 }}><Compass size={15} /> 思路方向</div>
                  <div className="prompt-dir">
                    {(p.directions || []).map((d: any, i: number) => (
                      <div key={i} className="dir-card">
                        <b><span className="badge badge-coral" style={{ padding: '0 6px' }}>{d.level}</span>{d.name}</b>
                        <p>{d.angle}</p>
                        <div className="dir-thesis">关键结论：{d.thesis}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="row mt-3" style={{ gap: 8, flexWrap: 'wrap' }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => setOpen((o) => ({ ...o, [p.id]: !o[p.id] }))}>{isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />} {isOpen ? '收起步骤、公式与易错' : '看解题步骤、关键公式与易错提醒'}</button>
                </div>

                {isOpen && (
                  <div className="prompt-more mt-2">
                    <div className="prompt-more">
                      <div className="pm-row"><b><Layers size={14} style={{ verticalAlign: -2 }} /> 解题步骤：</b><span>{(p.structures || []).map((s: any, i: number) => <span key={i} style={{ display: 'inline-block', marginRight: 10 }}><b style={{ color: 'var(--violet)' }}>{s.name}</b>（{s.parts.join(' → ')}）</span>)}</span></div>
                      <div className="pm-row"><b><AlertTriangle size={14} style={{ verticalAlign: -2 }} /> 易错提醒：</b><span>{(p.pitfalls || []).join('；')}</span></div>
                      <div className="pm-row"><b><BookOpen size={14} style={{ verticalAlign: -2 }} /> 关键公式 / 模型：</b><span>{(p.materials || []).join('；')}</span></div>
                    </div>
                  </div>
                )}
                <div className="row mt-3" style={{ gap: 8, flexWrap: 'wrap' }}>
                  <button className="btn btn-soft btn-sm" onClick={() => setTab('samples')}>看对应规范解答 <ArrowRight size={14} /></button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
