async function handleFail(r: Response, msg?: string): Promise<never> {
  if (r.status === 401 && !r.url?.includes('/api/auth/')) {
    window.dispatchEvent(new Event('auth:unauthorized'));
  }
  throw new Error(msg || `请求失败（${r.status}）`);
}
function notifyLicenseRequired(r: Response, j: any) {
  if (r.status === 403 && j?.code === 'LICENSE_REQUIRED') {
    window.dispatchEvent(new CustomEvent('license:required', { detail: j }));
  }
}
async function parseOrFail<T>(r: Response): Promise<T> {
  if (!r.ok) {
    let msg = ''; let j: any = null;
    try { j = await r.json(); if (j?.error) msg = j.error; } catch { /* ignore */ }
    notifyLicenseRequired(r, j);
    return handleFail(r, msg);
  }
  return r.json();
}
export async function apiGet<T = any>(path: string): Promise<T> {
  let r: Response;
  try { r = await fetch(path); } catch { throw new Error('无法连接本地服务，请确认服务已启动'); }
  return parseOrFail<T>(r);
}
export async function apiPost<T = any>(path: string, body?: any): Promise<T> {
  let r: Response;
  try { r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body ?? {}) }); } catch { throw new Error('无法连接本地服务，请确认服务已启动'); }
  return parseOrFail<T>(r);
}
export async function apiPut<T = any>(path: string, body?: any): Promise<T> {
  let r: Response;
  try { r = await fetch(path, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body ?? {}) }); } catch { throw new Error('无法连接本地服务，请确认服务已启动'); }
  return parseOrFail<T>(r);
}

export interface StreamHandlers {
  onDelta?: (text: string) => void;
  onDone?: (full: string) => void;
  onError?: (msg: string) => void;
}

/** POST 并以 SSE 读取流式回答（AI 助教 / 对话 / 讲解） */
export async function apiStream(path: string, body: any, handlers: StreamHandlers = {}, signal?: AbortSignal): Promise<string> {
  let full = '';
  try {
    const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body ?? {}), signal });
    if (!r.ok || !r.body) {
      let msg = `请求失败（${r.status}）`; let j: any = null;
      try { j = await r.json(); if (j?.error) msg = j.error; } catch { /* ignore */ }
      notifyLicenseRequired(r, j);
      handlers.onError?.(msg);
      return full;
    }
    const reader = r.body.getReader(); const decoder = new TextDecoder('utf-8'); let buf = '';
    const handleLine = (line: string) => {
      const s = line.trim(); if (!s.startsWith('data:')) return;
      const payload = s.slice(5).trim(); if (payload === '[DONE]') return;
      try {
        const j = JSON.parse(payload);
        if (j.error) {
          if (j.code === 'LICENSE_REQUIRED') window.dispatchEvent(new CustomEvent('license:required', { detail: j }));
          handlers.onError?.(j.error); return;
        }
        if (j.delta) { full += j.delta; handlers.onDelta?.(j.delta); }
      } catch { /* 忽略心跳 */ }
    };
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split('\n'); buf = lines.pop() || '';
      for (const line of lines) handleLine(line);
    }
    if (buf) handleLine(buf);
    handlers.onDone?.(full);
    return full;
  } catch (e: any) {
    if (e?.name !== 'AbortError') handlers.onError?.(e?.message || '网络异常');
    return full;
  }
}

export function fmtMinutes(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
export function fmtClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
export function todayLabel(): string {
  const d = new Date();
  const w = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日 · 周${w}`;
}
export function greeting(): string {
  const h = new Date().getHours();
  if (h < 6) return '夜深了';
  if (h < 11) return '早上好';
  if (h < 14) return '中午好';
  if (h < 18) return '下午好';
  return '晚上好';
}
export function pct(p: number): string { return `${Math.round((p || 0) * 100)}%`; }
export function refreshShell() { window.dispatchEvent(new Event('shell:refresh')); }

/* ---------------- 浏览器语音朗读（中文） ---------------- */
export function speakText(text: string, rate = 0.85): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text || '').replace(/\n/g, '，'));
    u.lang = 'zh-CN';
    u.rate = rate;
    u.pitch = 1;
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find((v) => /^zh[-_]CN/i.test(v.lang) && /Xiaoxiao|Yunxi|Microsoft|Google|Natural|Tingting/i.test(v.name)) || voices.find((v) => /^zh/i.test(v.lang));
    if (voice) u.voice = voice;
    window.speechSynthesis.speak(u);
    return true;
  } catch { return false; }
}
export function stopSpeak() {
  try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
}

/* ---------------- 词句工具 ---------------- */
export function tokenize(s: string): string[] {
  return String(s || '').toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9'\s-]/g, ' ').split(/\s+/).filter(Boolean);
}
/** 最长公共子序列长度，用于计算语序/用词准确率 */
export function lcsLength(a: string[], b: string[]): number {
  const n = a.length; const m = b.length;
  if (!n || !m) return 0;
  const dp = new Array(m + 1).fill(0);
  for (let i = 1; i <= n; i += 1) {
    let prev = 0;
    for (let j = 1; j <= m; j += 1) {
      const tmp = dp[j];
      if (a[i - 1] === b[j - 1]) dp[j] = prev + 1;
      else dp[j] = Math.max(dp[j], dp[j - 1]);
      prev = tmp;
    }
  }
  return dp[m];
}
export function sentenceAccuracy(target: string, typed: string): number {
  const t = tokenize(target); const u = tokenize(typed);
  if (!t.length) return 0;
  if (!u.length) return 0;
  const matched = lcsLength(t, u);
  return Math.round((matched / Math.max(t.length, u.length)) * 100);
}
export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
