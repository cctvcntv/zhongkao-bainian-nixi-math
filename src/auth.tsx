import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiGet, apiPost } from './api';
import { stageInfo, stageLabel as stageLabelOf, type StageId } from './stages';

export interface AuthUser {
  id: number;
  username: string;
  displayName: string;
  stage: StageId;
  prefs: Record<string, string>;
}

interface AuthCtxType {
  user: AuthUser | null;
  loading: boolean;
  refresh: () => Promise<void>;
  setUser: (u: AuthUser | null) => void;
  logout: () => Promise<void>;
  stage: StageId;
  stageLabel: string;
}

const AuthCtx = createContext<AuthCtxType>({
  user: null, loading: true, refresh: async () => {}, setUser: () => {}, logout: async () => {}, stage: 'g3', stageLabel: '初三',
});
export function useAuth() { return useContext(AuthCtx); }
export { stageLabelOf };

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try { const d = await apiGet('/api/auth/me'); setUser(d.user || null); } catch { setUser(null); }
    setLoading(false);
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  // 页面标题随登录账号的学段变化
  useEffect(() => {
    const label = user ? stageLabelOf(user.stage) : '';
    document.title = user ? `百日逆袭 · 中考数学（${label}）` : '百日逆袭 · 中考数学';
  }, [user]);

  useEffect(() => {
    const fn = () => setUser(null);
    window.addEventListener('auth:unauthorized', fn);
    return () => window.removeEventListener('auth:unauthorized', fn);
  }, []);

  const logout = useCallback(async () => {
    try { await apiPost('/api/auth/logout'); } catch { /* ignore */ }
    setUser(null);
  }, []);

  const stage = stageInfo(user?.stage).id;
  const stageLabel = stageLabelOf(stage);
  return <AuthCtx.Provider value={{ user, loading, refresh, setUser, logout, stage, stageLabel }}>{children}</AuthCtx.Provider>;
}
