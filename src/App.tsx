import { useCallback, useEffect, useState } from 'react';
import { Routes, Route, NavLink, useLocation, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth';
import LoginPage from './pages/LoginPage';
import {
  Home, Library, Brain, CalendarCheck, Flag, BookOpen, Compass, Feather, ClipboardCheck, Sparkles, Flower2, BarChart3, Settings, Flame, GraduationCap, User, Target, Lightbulb, Timer, HeartHandshake,
} from 'lucide-react';
import { apiGet } from './api';
import { ToastProvider } from './components/ui';
import LicenseRequiredModal from './components/LicenseRequiredModal';
import FocusPet from './components/FocusPet';
import TodayPage from './pages/TodayPage';
import RecitePage from './pages/RecitePage';
import ReciteDetailPage from './pages/ReciteDetailPage';
import StudyPage from './pages/StudyPage';
import MemoryPage from './pages/MemoryPage';
import PlanPage from './pages/PlanPage';
import CampaignPage from './pages/CampaignPage';
import ReadingListPage from './pages/ReadingListPage';
import ReadingPage from './pages/ReadingPage';
import PlaybookPage from './pages/PlaybookPage';
import PlaybookDetailPage from './pages/PlaybookDetailPage';
import EssayPage from './pages/EssayPage';
import EssayDetailPage from './pages/EssayDetailPage';
import PracticePage from './pages/PracticePage';
import PracticePlayPage from './pages/PracticePlayPage';
import TutorPage from './pages/TutorPage';
import FeihuaPage from './pages/FeihuaPage';
import ReportPage from './pages/ReportPage';
import SettingsPage from './pages/SettingsPage';
import SyllabusPage from './pages/SyllabusPage';
import MethodPage from './pages/MethodPage';
import FocusPage from './pages/FocusPage';
import MindPage from './pages/MindPage';

const NAV_LEARN = [
  { to: '/', label: '今日学习', icon: Home, end: true },
  { to: '/syllabus', label: '知识点地图', icon: Target },
  { to: '/recite', label: '公式馆', icon: Library },
  { to: '/memory', label: '记忆实验室', icon: Brain },
  { to: '/plan', label: '学习计划', icon: CalendarCheck },
  { to: '/campaign', label: '百日作战', icon: Flag },
];
const NAV_HABIT = [
  { to: '/method', label: '学习方法', icon: Lightbulb },
  { to: '/focus', label: '专注自习室', icon: Timer },
  { to: '/mind', label: '心态加油站', icon: HeartHandshake },
];
const NAV_INPUT = [
  { to: '/reading', label: '每日精讲', icon: BookOpen },
  { to: '/playbook', label: '题型攻略', icon: Compass },
  { to: '/essay', label: '压轴题工坊', icon: Feather },
  { to: '/practice', label: '每日一练', icon: ClipboardCheck },
  { to: '/tutor', label: 'AI 助学', icon: Sparkles },
];
const NAV_RELAX = [
  { to: '/feihua', label: '速算闯关', icon: Flower2 },
];
const NAV_FEEDBACK = [
  { to: '/report', label: '学情报告', icon: BarChart3 },
  { to: '/settings', label: '设置', icon: Settings },
];
const BOTTOM = [
  { to: '/', label: '今日', icon: Home, end: true },
  { to: '/recite', label: '公式', icon: Library },
  { to: '/reading', label: '精讲', icon: BookOpen },
  { to: '/practice', label: '练习', icon: ClipboardCheck },
  { to: '/settings', label: '我的', icon: User },
];

interface Summary {
  daysLeft: number; examDate: string; streakDays: number; estimated: number; scoreLabel: string; level: number;
  avgRetention: number; mastered: number; tracked: number; reciteTotal: number;
  petStageIndex: number; petStage: string; todayFocus: number;
}

function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { stageLabel } = useAuth();
  const [summary, setSummary] = useState<Summary | null>(null);

  const load = useCallback(() => {
    apiGet('/api/today').then((d) => {
      const s = d.summary;
      setSummary({
        daysLeft: s.daysLeft, examDate: s.examDate, streakDays: s.streakDays, estimated: s.estimated, scoreLabel: s.scoreLabel, level: s.level,
        avgRetention: s.avgRetention, mastered: s.mastered, tracked: s.tracked, reciteTotal: s.reciteTotal,
        petStageIndex: d.focus?.pet?.stageIndex ?? 0, petStage: d.focus?.pet?.stage || '小π（幼崽）', todayFocus: d.focus?.todayMinutes ?? 0,
      });
    }).catch(() => {});
  }, []);

  useEffect(() => { load(); }, [location.pathname, load]);
  useEffect(() => {
    const fn = () => load();
    window.addEventListener('shell:refresh', fn);
    return () => window.removeEventListener('shell:refresh', fn);
  }, [load]);
  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">数</div>
          <div>
            <div className="brand-name">百日逆袭</div>
            <div className="brand-sub">中考数学 · {stageLabel}</div>
          </div>
        </div>
        <nav className="nav">
          <div className="nav-sep">学习闭环</div>
          {NAV_LEARN.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <n.icon size={18} /> {n.label}
            </NavLink>
          ))}
          <div className="nav-sep">习惯与状态</div>
          {NAV_HABIT.map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <n.icon size={18} /> {n.label}
            </NavLink>
          ))}
          <div className="nav-sep">输入与输出</div>
          {NAV_INPUT.map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <n.icon size={18} /> {n.label}
            </NavLink>
          ))}
          <div className="nav-sep">轻松一下</div>
          {NAV_RELAX.map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <n.icon size={18} /> {n.label}
            </NavLink>
          ))}
          <div className="nav-sep">反馈与设置</div>
          {NAV_FEEDBACK.map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <n.icon size={18} /> {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <NavLink to="/focus" className="sidebar-pet" title="打开专注自习室">
            <FocusPet stageIndex={summary?.petStageIndex ?? 0} size={36} mood="idle" />
            <div className="grow">
              <b>{summary?.petStage || '小π（幼崽）'}</b>
              <span>今日专注 {summary?.todayFocus ?? 0} 分钟 · 去陪它</span>
            </div>
          </NavLink>
          <div className="count-card">
            <div className="cc-label">距 {summary?.examDate ? summary.examDate.slice(0, 4) : '2027'} 年中考</div>
            <div className="cc-num">{summary ? summary.daysLeft : '—'}<small>天</small></div>
            <div className="cc-meter"><div style={{ width: `${Math.round((summary?.avgRetention || 0) * 100)}%` }} /></div>
            <div className="cc-date">{summary ? `记忆保持率 ${Math.round(summary.avgRetention * 100)}% · ${summary.estimated || '—'} 分` : '加载中…'}</div>
          </div>
        </div>
      </aside>

      <div className="main">
        <div className="mobile-top">
          <div className="mt-brand">
            <div className="brand-mark">数</div>
            <div className="mt-name">百日逆袭 · 中考数学</div>
          </div>
          <div className="row" style={{ gap: 6 }}>
            {summary && <span className="badge badge-amber"><Flame size={12} /> {summary.streakDays} 天</span>}
            <span className="badge badge-green"><GraduationCap size={12} /> {summary ? summary.estimated || '—' : '—'} 分</span>
          </div>
        </div>
        <div className="main-inner">{children}</div>
      </div>

      <nav className="bottom-nav">
        {BOTTOM.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `bottom-item ${isActive ? 'active' : ''}`}>
            <n.icon size={20} />
            <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

function Gated() {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="auth-loading"><div className="brand-mark" style={{ width: 48, height: 48, fontSize: 22 }}>数</div><div>正在进入…</div></div>;
  }
  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<TodayPage />} />
        <Route path="/syllabus" element={<SyllabusPage />} />
        <Route path="/method" element={<MethodPage />} />
        <Route path="/focus" element={<FocusPage />} />
        <Route path="/mind" element={<MindPage />} />
        <Route path="/recite" element={<RecitePage />} />
        <Route path="/recite/:id" element={<ReciteDetailPage />} />
        <Route path="/study" element={<StudyPage />} />
        <Route path="/memory" element={<MemoryPage />} />
        <Route path="/plan" element={<PlanPage />} />
        <Route path="/campaign" element={<CampaignPage />} />
        <Route path="/reading" element={<ReadingListPage />} />
        <Route path="/reading/:id" element={<ReadingPage />} />
        <Route path="/playbook" element={<PlaybookPage />} />
        <Route path="/playbook/:id" element={<PlaybookDetailPage />} />
        <Route path="/essay" element={<EssayPage />} />
        <Route path="/essay/:id" element={<EssayDetailPage />} />
        <Route path="/practice" element={<PracticePage />} />
        <Route path="/practice/:id" element={<PracticePlayPage />} />
        <Route path="/tutor" element={<TutorPage />} />
        <Route path="/feihua" element={<FeihuaPage />} />
        <Route path="/report" element={<ReportPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/login" element={<Navigate to="/" replace />} />
        <Route path="*" element={<div className="card" style={{ textAlign: 'center', padding: 44 }}>页面不存在，<a href="/" style={{ color: 'var(--coral)', fontWeight: 700 }}>返回今日学习</a></div>} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Gated />
        <LicenseRequiredModal />
      </AuthProvider>
    </ToastProvider>
  );
}
