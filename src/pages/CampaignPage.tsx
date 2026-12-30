import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Flag, Swords, Shield, Trophy, CheckCircle2, Lock, Sparkles, ArrowRight, BookOpen, Feather, MapPin } from 'lucide-react';
import { apiGet } from '../api';
import { Loading, PageHead, Ring, Bar, Badge } from '../components/ui';

const PHASE_ICON: Record<string, any> = { foundation: Shield, breakthrough: Swords, sprint: Trophy };
const PHASE_CLS: Record<string, string> = { foundation: 'cp-foundation', breakthrough: 'cp-reading', sprint: 'cp-sprint' };

export default function CampaignPage() {
  const nav = useNavigate();
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState('');
  useEffect(() => { apiGet('/api/campaign').then(setData).catch((e) => setErr(e.message)); }, []);

  if (err) return <div className="card">加载失败：{err}</div>;
  if (!data) return <div className="card"><Loading text="正在展开百日作战地图…" /></div>;
  const { day, daysLeft, phases, totalProgress, activeToday, stats } = data;

  return (
    <div>
      <PageHead title="百日作战" sub="把 100 天拆成三个可通关的营地：先养成每天记公式的习惯，再突破题型与模块，最后冲刺压轴与限时套练。每一关都有可量化的指标与 Boss 任务。" />

      <div className="campaign-hero">
        <div className="campaign-hero-left">
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            <span className="badge badge-ink" style={{ background: 'rgba(255,255,255,.14)' }}><MapPin size={12} /> {data.stage?.label || '初三'} · {data.stage?.bookLabel || '九上'}</span>
            <span className="badge badge-ink" style={{ background: 'rgba(255,255,255,.14)' }}><Flag size={12} /> 第 {day} / 100 天</span>
            <span className="badge badge-ink" style={{ background: 'rgba(255,255,255,.14)' }}>距中考 {daysLeft} 天</span>
            {activeToday ? <span className="badge badge-green"><CheckCircle2 size={12} /> 今日已行动</span> : <span className="badge badge-amber">今日还没开始</span>}
          </div>
          <div className="campaign-title">百日逆袭 · 数学三大营</div>
          <div className="campaign-desc">预估分 {stats.estimated || '—'} / 120（{stats.scoreLabel}）· 已掌握 {stats.mastered} 张公式卡。别追求一次学完，追求每天都回来：公式靠间隔，方法靠精讲，压轴靠规范拆解。</div>
          <div className="row mt-3" style={{ gap: 9, flexWrap: 'wrap' }}>
            <button className="btn btn-light btn-sm" onClick={() => nav('/study?mode=mixed')}><Sparkles size={14} /> 去记公式</button>
            <button className="btn btn-outline-light btn-sm" onClick={() => nav('/reading')}><BookOpen size={14} /> 去精讲</button>
            <button className="btn btn-outline-light btn-sm" onClick={() => nav('/essay')}><Feather size={14} /> 去压轴题工坊</button>
          </div>
        </div>
        <div className="campaign-hero-ring">
          <Ring value={totalProgress / 100} size={150} stroke={11} color="#e2b45a" track="rgba(255,255,255,.14)">
            <div>
              <div className="ring-num">{totalProgress}%</div>
              <div className="ring-cap">总进度</div>
            </div>
          </Ring>
        </div>
      </div>

      <div className="campaign-roadmap">
        <div className="roadmap-line"><div style={{ width: `${totalProgress}%` }} /></div>
        <div className="roadmap-mark" style={{ left: 0 }}>第 1 天</div>
        <div className="roadmap-mark" style={{ left: '30%' }}>第 30 天</div>
        <div className="roadmap-mark" style={{ left: '70%' }}>第 70 天</div>
        <div className="roadmap-mark" style={{ left: '100%' }}>第 100 天</div>
      </div>

      <div className="campaign-phases">
        {phases.map((p: any) => {
          const Icon = PHASE_ICON[p.id] || Shield;
          return (
            <div key={p.id} className={`campaign-phase ${p.active ? 'active' : ''} ${p.unlocked ? 'done' : ''}`}>
              <div className="cp-head">
                <div className={`cp-icon ${PHASE_CLS[p.id] || 'cp-foundation'}`}><Icon size={22} /></div>
                <div className="grow">
                  <div className="cp-name">{p.name}</div>
                  <div className="cp-en">{p.en} · {p.range}</div>
                </div>
                <div className="cp-percent">{p.progress}%</div>
              </div>
              <div className="cp-desc">{p.desc}</div>
              <div className="cp-metrics">
                {p.metrics.map((m: any) => (
                  <div key={m.label} className="cp-metric">
                    <div className="row between"><span>{m.label}</span><span><b>{m.value}</b><small> / {m.target} {m.unit}</small></span></div>
                    <div className="mt-1"><Bar value={m.progress} height={6} color={p.active ? 'var(--coral)' : 'var(--violet)'} /></div>
                  </div>
                ))}
              </div>
              <div className="cp-boss">
                <div className="cp-boss-icon"><Swords size={15} /></div>
                <div>
                  <div className="cp-boss-label">BOSS 任务</div>
                  <div className="cp-boss-text">{p.boss}</div>
                </div>
              </div>
              <div className="row between" style={{ marginTop: 12 }}>
                <span className={`cp-badge ${p.unlocked ? 'on' : ''}`}>{p.unlocked ? <CheckCircle2 size={13} /> : <Lock size={13} />} {p.badge}{p.unlocked ? ' · 已通关' : ' · 待通关'}</span>
                {p.active && <Badge tone="coral">当前阶段</Badge>}
              </div>
            </div>
          );
        })}
      </div>

      <div className="card mt-4">
        <div className="card-title"><Flag size={17} /> 作战规则</div>
        <div className="campaign-rules">
          <div><b>每天先清到期</b><span>保持率低于 90% 的公式卡先复习，再学新公式；这比“先记新的”更省时间。</span></div>
          <div><b>小步高频</b><span>每天 30–45 分钟，胜过周末突击 3 小时；连续天数比单次时长更重要。</span></div>
          <div><b>输入输出配对</b><span>每看一道精讲，就做一组练习；每看一篇规范解答，就合上答案自己重做一遍。</span></div>
          <div><b>按数据调整</b><span>正确率下降就减少新公式量，保持稳定后再逐步加码；计划可随时重新生成。</span></div>
        </div>
        <div className="row mt-3 wrap" style={{ gap: 8 }}>
          <button className="btn btn-soft btn-sm" onClick={() => nav('/plan')}>查看 7 天计划 <ArrowRight size={14} /></button>
          <button className="btn btn-ghost btn-sm" onClick={() => nav('/report')}>看学情报告 <ArrowRight size={14} /></button>
        </div>
      </div>
    </div>
  );
}
