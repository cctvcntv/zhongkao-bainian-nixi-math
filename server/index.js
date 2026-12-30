// 服务端入口：本地多用户鉴权 + 初中数学学习引擎 API + 前端静态资源托管
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  db, ROOT, RECITE, RECITE_MAP, RECITE_KINDS, READINGS, PLAYBOOKS, ESSAY_PROMPTS, ESSAY_SAMPLES, PRACTICE_SETS, QUESTIONS, SYLLABUS, POEMS, METHODS, MINDSET,
  initDefaultUser, createUser, verifyUser, getUserById, publicUser, createToken, getUserIdByToken, deleteToken, changePassword,
  getUserPrefs, setUserPref, resetUserData, DEFAULT_USER, getSetting, setSetting, resolveStageInput,
} from './db.js';
import {
  getToday, getStats, getMemoryLab, getPlan, togglePlanTask, getCampaign, buildQueue, studyItem, getMemoryRow, serializeMemory, previewRatings,
  getReadingList, getReading, submitReading, getPlaybooks, getPlaybook,
  getPracticeSets, getPracticeSet, submitPractice, getEssays, getEssaySample, submitEssayAttempt,
  exportUserData, ensurePlan, todayStr, logActivity, getFeihuaPool, recordFeihua, RECITE_ORDERED, getSyllabus,
  getFocusState, recordFocus, DAILY_COUNT,
} from './engine.js';
import { STAGES, STAGE_META, normalizeStage, stageMeta, stageLabel, BOOKS, booksForStage, normalizeBook, defaultBookForStage, bookLabel, bookOrder } from './stages.js';
import { decryptLicense, evaluateLicensePayload, formatCnDate, activationMessage, licenseRequiredPayload, LICENSE_CONTACT, LICENSE_REQUIRED_MESSAGE, LICENSE_PLAN } from './license.js';
import { getLicenseStatus, publicLicenseStatus } from './licenseService.js';
import { llmStream, testConnection, testConnectionWithKey, systemAssistant, promptExplainQuestion, promptExplainRecite, promptEssayReview, promptReportAdvice } from './ai.js';

initDefaultUser();
const app = express();
app.use(express.json({ limit: '2mb' }));

const wrap = (fn) => (req, res) => Promise.resolve(fn(req, res)).catch((e) => {
  console.error('[api error]', req.method, req.path, e.message);
  if (!res.headersSent) res.status(e.status && e.status >= 400 && e.status < 600 ? e.status : 500).json({ error: e.message || '服务器内部错误' });
});

function parseCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) { try { out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim()); } catch { out[part.slice(0, i).trim()] = part.slice(i + 1).trim(); } }
  }
  return out;
}
const setAuthCookie = (res, token) => res.setHeader('Set-Cookie', `zkt_token=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${30 * 86400}`);
const clearAuthCookie = (res) => res.setHeader('Set-Cookie', 'zkt_token=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0');
const AUTH_FREE = new Set(['/api/health', '/api/auth/login', '/api/auth/register', '/api/auth/me', '/api/auth/logout']);

app.use((req, res, next) => {
  if (!req.path.startsWith('/api/') || AUTH_FREE.has(req.path)) return next();
  const token = parseCookies(req).zkt_token;
  const uid = getUserIdByToken(token);
  const user = uid ? getUserById(uid) : null;
  if (!user) return res.status(401).json({ error: '未登录或登录已过期' });
  req.user = user; req.uid = user.id; req.token = token; req.stage = normalizeStage(user.stage);
  next();
});

// 系统注册码门禁：未授权 / 已过期时，AI 功能统一返回 403 LICENSE_REQUIRED
function requireLicense(req, res, next) {
  const st = getLicenseStatus();
  if (st.active) return next();
  return res.status(403).json(licenseRequiredPayload(publicLicenseStatus(st)));
}
app.use('/api/ai', requireLicense);

/* ---------------- 基础与鉴权 ---------------- */
app.get('/api/health', (req, res) => res.json({
  ok: true, time: new Date().toISOString(),
  recite: RECITE.length, readings: READINGS.length, playbooks: PLAYBOOKS.length, essayPrompts: ESSAY_PROMPTS.length, essaySamples: ESSAY_SAMPLES.length,
  sets: PRACTICE_SETS.length, questions: QUESTIONS.length, syllabusPoints: (SYLLABUS.points || []).length, poems: POEMS.length, stages: STAGES.length,
  books: BOOKS.length, methods: (METHODS.methods || []).length, mindset: (MINDSET.cards || []).length, dailyCount: DAILY_COUNT,
}));

app.post('/api/auth/register', wrap(async (req, res) => {
  const { username, password, displayName, stage } = req.body || {};
  try {
    const user = createUser({ username, password, displayName: displayName || username, stage });
    const token = createToken(user.id); setAuthCookie(res, token);
    res.json({ user: publicUser(user) });
  } catch (e) { res.status(400).json({ error: e.message }); }
}));
app.post('/api/auth/login', wrap(async (req, res) => {
  const { username, password } = req.body || {};
  const row = verifyUser(username, password);
  if (!row) return res.status(400).json({ error: '用户名或密码不正确' });
  const token = createToken(row.id); setAuthCookie(res, token);
  res.json({ user: publicUser(getUserById(row.id)) });
}));
app.post('/api/auth/logout', wrap(async (req, res) => {
  const token = parseCookies(req).zkt_token; if (token) deleteToken(token);
  clearAuthCookie(res); res.json({ ok: true });
}));
app.get('/api/auth/me', wrap(async (req, res) => {
  const token = parseCookies(req).zkt_token; const uid = getUserIdByToken(token); const user = uid ? getUserById(uid) : null;
  res.json({
    user: publicUser(user),
    defaultAccount: user ? null : { username: DEFAULT_USER.username, password: DEFAULT_USER.password, book: DEFAULT_USER.book || '9a' },
    stages: STAGES.map((id) => ({ id, label: stageMeta(id).label, full: stageMeta(id).full, grade: stageMeta(id).grade, structureText: stageMeta(id).structureText, books: booksForStage(id).map((b) => ({ id: b.id, label: b.label, grade: b.grade, note: b.note })) })),
  });
}));
app.post('/api/account/password', wrap(async (req, res) => {
  const { oldPassword, newPassword } = req.body || {};
  try { changePassword(req.uid, oldPassword, newPassword); clearAuthCookie(res); res.json({ ok: true, relogin: true }); }
  catch (e) { res.status(400).json({ error: e.message }); }
}));

/* ---------------- 设置与数据 ---------------- */
function publicSettings(req) {
  const p = getUserPrefs(req.uid);
  const st = normalizeStage(p.stage);
  const book = normalizeBook(st, p.book);
  return {
    username: req.user.username, displayName: req.user.displayName, ...p,
    stage: st, book, bookLabel: bookLabel(book),
    stageLabel: stageLabel(st), stageFull: stageMeta(st).full, structureText: stageMeta(st).structureText,
    stageInfo: stageMeta(st),
    books: booksForStage(st).map((b) => ({ id: b.id, label: b.label, grade: b.grade, note: b.note, order: b.order })),
    stages: STAGES.map((id) => ({ id, label: stageMeta(id).label, full: stageMeta(id).full, grade: stageMeta(id).grade, structureText: stageMeta(id).structureText })),
    daily_minutes: Number(p.daily_minutes), target_score: Number(p.target_score), new_per_day: Number(p.new_per_day),
    reciteCount: RECITE.length, llm_model: 'deepseek-chat', license: publicLicenseStatus(getLicenseStatus()),
  };
}
app.get('/api/settings', wrap(async (req, res) => res.json(publicSettings(req))));
app.put('/api/settings', wrap(async (req, res) => {
  const b = req.body || {};
  const next = {};
  if (b.user_name !== undefined) { const s = String(b.user_name).trim(); if (!s || s.length > 20) return res.status(400).json({ error: '称呼需为 1–20 个字符' }); next.user_name = s; }
  if (b.exam_date !== undefined) {
    const s = String(b.exam_date).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(new Date(`${s}T12:00:00`).getTime())) return res.status(400).json({ error: '中考日期格式应为 YYYY-MM-DD' });
    next.exam_date = s;
  }
  if (b.daily_minutes !== undefined) { const n = Number(b.daily_minutes); if (!Number.isFinite(n) || n < 10 || n > 120) return res.status(400).json({ error: '每日时长应在 10–120 分钟之间' }); next.daily_minutes = String(Math.round(n)); }
  if (b.target_score !== undefined) { const n = Number(b.target_score); if (!Number.isFinite(n) || n < 60 || n > 120) return res.status(400).json({ error: '目标分数应在 60–120 之间（按中考数学 120 分制）' }); next.target_score = String(Math.round(n)); }
  if (b.new_per_day !== undefined) { const n = Number(b.new_per_day); if (!Number.isFinite(n) || n < 3 || n > 12) return res.status(400).json({ error: '每日新记公式卡应在 3–12 之间' }); next.new_per_day = String(Math.round(n)); }
  let targetStage = normalizeStage(getUserPrefs(req.uid).stage);
  if (b.stage !== undefined) {
    let stage;
    try { stage = resolveStageInput(b.stage); } catch (e) { return res.status(400).json({ error: e.message }); }
    next.stage = stage; targetStage = stage;
  }
  if (b.book !== undefined) {
    const bk = String(b.book || '');
    const allowed = booksForStage(targetStage).map((x) => x.id);
    if (!allowed.includes(bk)) return res.status(400).json({ error: `册次与学段不匹配：${stageLabel(targetStage)}可选 ${booksForStage(targetStage).map((x) => x.label).join(' / ')}` });
    next.book = bk;
  } else if (next.stage) {
    next.book = defaultBookForStage(next.stage);
  }
  for (const [k, v] of Object.entries(next)) setUserPref(req.uid, k, v);
  if (next.stage) db.prepare('UPDATE users SET stage=? WHERE id=?').run(next.stage, req.uid);
  if (Object.keys(next).length) db.prepare('DELETE FROM plan_tasks WHERE user_id=? AND date>=?').run(req.uid, todayStr());
  res.json(publicSettings(req));
}));
app.post('/api/reset', wrap(async (req, res) => { resetUserData(req.uid); res.json({ ok: true }); }));
app.get('/api/export', wrap(async (req, res) => {
  const data = exportUserData(req.uid);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="zhongkao-math-backup-${new Date().toISOString().slice(0, 10)}.json"`);
  res.send(JSON.stringify(data, null, 2));
}));

/* ---------------- 背记馆 ---------------- */
app.get('/api/recite/meta', (req, res) => res.json({ kinds: RECITE_KINDS, total: RECITE.length, stages: STAGES.map((id) => ({ id, ...stageMeta(id) })) }));
app.get('/api/recite', wrap(async (req, res) => {
  const { q = '', kind = '', status = 'all', sort = 'default', scope = '', limit = '60', offset = '0' } = req.query;
  const now = Date.now();
  const prefs = getUserPrefs(req.uid);
  const curBook = normalizeBook(prefs.stage, prefs.book);
  const lim = bookOrder(curBook);
  const memRows = db.prepare('SELECT * FROM item_memory WHERE user_id=?').all(req.uid);
  const memMap = new Map(memRows.map((r) => [r.item_id, r]));
  const decorate = (it) => {
    const row = memMap.get(it.id);
    const state = row ? (row.state || 'learning') : 'new';
    const due = row?.due_at ? new Date(row.due_at).getTime() <= now : false;
    const mem = row ? serializeMemory(row, now) : null;
    return { id: it.id, kind: it.kind, cat: it.cat, stage: it.stage || 'g3', book: it.book, bookLabel: bookLabel(it.book), chapter: it.chapter, title: it.title, source: it.source, front: it.front, prompt: it.prompt, zh: it.zh, core: it.core, scene: it.scene, palette: it.palette, caption: it.caption, hooks: it.hooks, traps: it.traps, tags: it.tags, frequency: it.frequency, memory: mem, state, due, retrievability: mem ? mem.retrievability : null };
  };
  // 进度闸门：只返回当前册次及以前学过的公式卡，后续册次内容不提前出现
  let items = RECITE.filter((it) => bookOrder(it.book || 'qc') <= lim).map(decorate);
  const counts = { all: items.length, new: items.filter((i) => i.state === 'new').length, due: items.filter((i) => i.due).length, learning: items.filter((i) => i.state === 'learning').length, review: items.filter((i) => i.state === 'review').length, mastered: items.filter((i) => i.state === 'mastered').length, byKind: {}, byStage: {}, byBook: {} };
  for (const k of RECITE_KINDS) {
    const sub = items.filter((i) => i.kind === k.id);
    counts.byKind[k.id] = { total: sub.length, mastered: sub.filter((i) => i.state === 'mastered').length, due: sub.filter((i) => i.due).length, tracked: sub.filter((i) => i.state !== 'new').length };
  }
  for (const s of STAGES) {
    const sub = items.filter((i) => i.stage === s);
    counts.byStage[s] = { total: sub.length, mastered: sub.filter((i) => i.state === 'mastered').length, tracked: sub.filter((i) => i.state !== 'new').length };
  }
  for (const b of BOOKS) {
    const sub = items.filter((i) => i.book === b.id);
    if (sub.length) counts.byBook[b.id] = { total: sub.length, mastered: sub.filter((i) => i.state === 'mastered').length, label: b.label };
  }
  const ql = String(q).trim().toLowerCase();
  if (kind) items = items.filter((i) => i.kind === kind);
  if (ql) items = items.filter((i) => `${i.title}${i.front}${i.source}${i.zh}${(i.tags || []).join('')}`.toLowerCase().includes(ql));
  if (String(scope) === 'stage') items = items.filter((i) => i.book === curBook);
  if (String(scope) === 'poems') items = items.filter((i) => POEMS.some((p) => (p.keys || [p.name]).some((k) => `${i.title || ''} ${i.front || ''} ${i.source || ''}`.includes(k))));
  if (String(scope) === 'gongshi') items = items.filter((i) => i.kind === 'gongshi');
  if (status === 'new') items = items.filter((i) => i.state === 'new');
  else if (status === 'due') items = items.filter((i) => i.due);
  else if (status === 'learning') items = items.filter((i) => i.state === 'learning');
  else if (status === 'review') items = items.filter((i) => i.state === 'review');
  else if (status === 'mastered') items = items.filter((i) => i.state === 'mastered');
  if (sort === 'weak') items.sort((a, b) => (a.retrievability ?? 9) - (b.retrievability ?? 9));
  else if (sort === 'frequency') items.sort((a, b) => (b.frequency || 0) - (a.frequency || 0));
  else if (sort === 'stage') items.sort((a, b) => bookOrder(a.book || 'qc') - bookOrder(b.book || 'qc'));
  else if (sort === 'default' && !kind) { const idx = new Map(RECITE_ORDERED.map((x, i) => [x.id, i])); items.sort((a, b) => (idx.get(a.id) ?? 999) - (idx.get(b.id) ?? 999)); }
  const total = items.length;
  const off = Math.max(0, Number(offset) || 0); const limN = Math.min(200, Math.max(1, Number(limit) || 60));
  res.json({ total, items: items.slice(off, off + limN), counts, kinds: RECITE_KINDS, userStage: req.stage, book: curBook, bookLabel: bookLabel(curBook) });
}));
app.get('/api/recite/:id', wrap(async (req, res) => {
  const id = String(req.params.id || '');
  const item = RECITE_MAP.get(id);
  if (!item) return res.status(404).json({ error: '条目不存在' });
  const prefs = getUserPrefs(req.uid);
  const curBook = normalizeBook(prefs.stage, prefs.book);
  if (bookOrder(item.book || 'qc') > bookOrder(curBook)) {
    return res.status(404).json({ error: `该公式卡属于${bookLabel(item.book)}内容，当前进度（${bookLabel(curBook)}）尚未学到` });
  }
  const row = getMemoryRow(req.uid, id);
  res.json({ item, memory: row ? serializeMemory(row) : null, preview: previewRatings(row), total: RECITE.length });
}));

/* ---------------- 背诵训练 / 今日 / 统计 ---------------- */
app.get('/api/study/queue', wrap(async (req, res) => {
  const prefs = getUserPrefs(req.uid);
  const mode = ['mixed', 'review', 'new'].includes(String(req.query.mode)) ? String(req.query.mode) : 'mixed';
  const limit = Number(req.query.limit) || 16;
  const kind = RECITE_KINDS.some((k) => k.id === String(req.query.kind)) ? String(req.query.kind) : '';
  res.json(buildQueue(req.uid, prefs, { mode, limit, kind }));
}));
app.post('/api/recite/:id/review', wrap(async (req, res) => {
  const { rating, responseMs = 0 } = req.body || {};
  if (![1, 2, 3, 4].includes(Number(rating))) return res.status(400).json({ error: '评分应为 1–4' });
  res.json(studyItem(req.uid, String(req.params.id || ''), { rating: Number(rating), responseMs: Number(responseMs) || 0 }));
}));
app.get('/api/today', wrap(async (req, res) => { res.json(getToday(req.uid)); }));
app.get('/api/stats', wrap(async (req, res) => { res.json(getStats(req.uid, req.stage)); }));
app.get('/api/memory', wrap(async (req, res) => { res.json(getMemoryLab(req.uid)); }));
app.get('/api/campaign', wrap(async (req, res) => { res.json(getCampaign(req.uid)); }));
app.get('/api/syllabus', wrap(async (req, res) => { res.json(getSyllabus(req.uid, req.stage)); }));

/* ---------------- 学习方法与心态（静态内容资产） ---------------- */
app.get('/api/methods', wrap(async (req, res) => res.json({ ...METHODS, stage: { id: req.stage, ...stageMeta(req.stage) } })));
app.get('/api/mindset', wrap(async (req, res) => res.json({ ...MINDSET, stage: { id: req.stage, ...stageMeta(req.stage) } })));

/* ---------------- 专注自习室 ---------------- */
app.get('/api/focus', wrap(async (req, res) => res.json(getFocusState(req.uid))));
app.post('/api/focus', wrap(async (req, res) => {
  const minutes = Number(req.body?.minutes);
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 120) return res.status(400).json({ error: '专注时长应在 1–120 分钟之间' });
  res.json(recordFocus(req.uid, { minutes, mode: String(req.body?.mode || 'focus'), ref: String(req.body?.ref || '') }));
}));

/* ---------------- 学习计划 ---------------- */
app.get('/api/plan', wrap(async (req, res) => { res.json(getPlan(req.uid)); }));
app.post('/api/plan/regenerate', wrap(async (req, res) => { ensurePlan(req.uid, getUserPrefs(req.uid), true); res.json(getPlan(req.uid)); }));
app.put('/api/plan/tasks/:id', wrap(async (req, res) => {
  const id = Number(req.params.id); if (!Number.isFinite(id)) return res.status(400).json({ error: '任务 ID 不合法' });
  res.json(togglePlanTask(req.uid, id, !!req.body?.done));
}));

/* ---------------- 每日精读 ---------------- */
app.get('/api/readings', wrap(async (req, res) => { res.json({ readings: getReadingList(req.uid), total: READINGS.length }); }));
app.get('/api/readings/:id', wrap(async (req, res) => { res.json(getReading(req.uid, req.params.id)); }));
app.post('/api/readings/:id/submit', wrap(async (req, res) => {
  const answers = Array.isArray(req.body?.answers) ? req.body.answers.map((x) => Number(x)) : [];
  res.json(submitReading(req.uid, req.params.id, { answers, durationMs: Number(req.body?.durationMs) || 0 }));
}));

/* ---------------- 题型攻略 ---------------- */
app.get('/api/playbooks', wrap(async (req, res) => {
  const list = getPlaybooks(req.uid, req.stage);
  res.json({ playbooks: list, total: list.length, stage: { id: req.stage, ...stageMeta(req.stage) } });
}));
app.get('/api/playbooks/:id', wrap(async (req, res) => { res.json(getPlaybook(req.uid, req.params.id, { markViewed: String(req.query.view || '') === '1', stage: req.stage })); }));

/* ---------------- 每日一练 / 专项训练 ---------------- */
app.get('/api/practice/sets', wrap(async (req, res) => { res.json(getPracticeSets(req.uid, req.stage)); }));
app.get('/api/practice/sets/:id', wrap(async (req, res) => { res.json(getPracticeSet(req.uid, req.params.id, req.stage)); }));
app.post('/api/practice/sets/:id/submit', wrap(async (req, res) => {
  const answers = req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {};
  const questionIds = Array.isArray(req.body?.questionIds) ? req.body.questionIds.slice(0, 40).map((x) => String(x)) : null;
  res.json(submitPractice(req.uid, req.params.id, { answers, questionIds, durationMs: Number(req.body?.durationMs) || 0, stage: req.stage }));
}));

/* ---------------- 作文工坊 ---------------- */
app.get('/api/essays', wrap(async (req, res) => { res.json(getEssays(req.uid)); }));
app.get('/api/essays/samples/:id', wrap(async (req, res) => { res.json(getEssaySample(req.uid, req.params.id)); }));
app.post('/api/essays/samples/:id/attempt', wrap(async (req, res) => { res.json(submitEssayAttempt(req.uid, req.params.id, { content: String(req.body?.content || '') })); }));

/* ---------------- 飞花令 ---------------- */
app.get('/api/feihua/pool', wrap(async (req, res) => { res.json(getFeihuaPool(req.uid, String(req.query.char || '月'))); }));
app.post('/api/feihua/record', wrap(async (req, res) => { res.json(recordFeihua(req.uid, req.body || {})); }));

/* ---------------- 系统注册码授权（全局，单机生效） ---------------- */
app.get('/api/license', wrap(async (req, res) => {
  res.json({ license: publicLicenseStatus(getLicenseStatus()), contact: LICENSE_CONTACT, message: LICENSE_REQUIRED_MESSAGE });
}));
app.post('/api/license/activate', wrap(async (req, res) => {
  const clean = String(req.body?.code || '').replace(/\s+/g, '');
  if (!clean) return res.status(400).json({ error: '请输入注册码' });
  const dec = decryptLicense(clean);
  if (!dec.ok) return res.status(400).json({ error: dec.error });
  const p = dec.payload;
  const ev = evaluateLicensePayload(p);
  if (!ev.valid) {
    const msg = ev.reason === 'expired'
      ? `该注册码已过期（有效期至${formatCnDate(p.e)}），请联系项目作者（乐呵，13520011319、17611186113）获取新的注册码`
      : '注册码内容无效';
    return res.status(400).json({ error: msg });
  }
  let test;
  try { test = await testConnectionWithKey(p.k); }
  catch (e) { console.error('[license verify failed]', e.message); return res.status(502).json({ error: `注册码有效（有效期至${formatCnDate(p.e)}），但 AI 服务暂时连接失败，请检查网络后重试` }); }
  setSetting('license_code', clean);
  setSetting('license_exp', p.e);
  setSetting('license_plan', LICENSE_PLAN);
  setSetting('license_activated_at', new Date().toISOString());
  setSetting('llm_provider', 'deepseek');
  setSetting('llm_base_url', 'https://api.deepseek.com');
  setSetting('llm_model', 'deepseek-chat');
  res.json({ ok: true, message: activationMessage(p.e), license: publicLicenseStatus(getLicenseStatus()), test: { ok: true, reply: test.reply, latencyMs: test.latencyMs, model: test.model } });
}));

/* ---------------- AI 助学 ---------------- */
function cleanMessages(input, max = 16, maxChars = 3000) {
  return (Array.isArray(input) ? input : [])
    .filter((m) => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string' && m.content.trim())
    .slice(-max)
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, maxChars) }));
}
const cap = (x, n) => String(x ?? '').slice(0, n);

app.post('/api/ai/chat', wrap(async (req, res) => {
  const messages = cleanMessages(req.body?.messages, 16);
  if (!messages.length) return res.status(400).json({ error: '消息不能为空' });
  logActivity(req.uid, { kind: 'ai', ref: 'chat' });
  await llmStream(res, [systemAssistant(stageLabel(req.stage)), ...messages], { maxTokens: 1800, temperature: 0.5 });
}));

app.post('/api/ai/explain', wrap(async (req, res) => {
  const b = req.body || {};
  const kind = String(b.kind || 'question');
  if (kind === 'question') {
    if (!b.stem) return res.status(400).json({ error: '缺少题目内容' });
    const messages = promptExplainQuestion({
      section: cap(b.section, 40), kindLabel: cap(b.kindLabel, 40), tags: Array.isArray(b.tags) ? b.tags.slice(0, 6).map((t) => cap(t, 20)).join('、') : cap(b.tags, 40),
      stem: cap(b.stem, 2500), options: Array.isArray(b.options) ? b.options.slice(0, 7).map((o) => cap(o, 500)) : [],
      answer: typeof b.answer === 'number' ? b.answer : cap(b.answer, 500), answerText: cap(b.answerText, 1200),
      userAnswer: typeof b.userAnswer === 'number' ? b.userAnswer : undefined, userText: cap(b.userText, 800),
      explain: cap(b.explain, 1200), template: cap(b.template, 400),
    });
    logActivity(req.uid, { kind: 'ai', ref: 'explain:question' });
    await llmStream(res, messages, { maxTokens: 1900, temperature: 0.4 });
  } else if (kind === 'recite') {
    const item = RECITE_MAP.get(String(b.itemId || ''));
    if (!item) return res.status(400).json({ error: '缺少条目' });
    const messages = promptExplainRecite({
      kind: item.kind, kindLabel: cap(b.kindLabel, 30), title: cap(item.title, 60), front: cap(item.front, 400), source: cap(item.source, 60),
      prompt: cap(item.prompt, 600), answer: cap(item.answer, 1000),
      image: cap(item.hooks?.image, 400), story: cap(item.hooks?.story, 400), rhyme: cap(item.hooks?.rhyme, 300), exam: cap(item.hooks?.exam, 400),
    });
    logActivity(req.uid, { kind: 'ai', ref: 'explain:recite' });
    await llmStream(res, messages, { maxTokens: 1600, temperature: 0.55 });
  } else if (kind === 'report') {
    const stats = getStats(req.uid, req.stage);
    logActivity(req.uid, { kind: 'ai', ref: 'explain:report' });
    await llmStream(res, promptReportAdvice(stats, getUserPrefs(req.uid)), { maxTokens: 1800, temperature: 0.5 });
  } else return res.status(400).json({ error: '不支持的讲解类型' });
}));

app.post('/api/ai/essay', wrap(async (req, res) => {
  const essay = String(req.body?.essay || '').trim();
  if (essay.length < 20) return res.status(400).json({ error: '请先把解答过程粘贴或输入进来（至少 20 字）' });
  logActivity(req.uid, { kind: 'ai', ref: 'essay-review' });
  await llmStream(res, promptEssayReview({ essay: essay.slice(0, 4500), promptText: cap(req.body?.promptText, 800) }), { maxTokens: 2200, temperature: 0.4 });
}));

app.post('/api/ai/test', wrap(async (req, res) => res.json(await testConnection())));

/* ---------------- 静态资源与 SPA 回退 ---------------- */
const DIST = path.join(ROOT, 'dist');
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST, { index: false }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(DIST, 'index.html'));
  });
}
app.use((req, res) => res.status(404).json({ error: '接口不存在' }));

const PORT = Number(process.env.PORT) || 8797;
const HOST = process.env.HOST || '127.0.0.1';
app.listen(PORT, HOST, () => {
  console.log(`[math-junior] 百日逆袭 · 中考数学 已启动: http://${HOST}:${PORT}`);
  console.log(`[math-junior] 公式卡 ${RECITE.length} 张 / 每日精讲 ${READINGS.length} 篇 / 题型攻略 ${PLAYBOOKS.length} 个 / 压轴规范解答 ${ESSAY_SAMPLES.length} 篇 / 题组 ${PRACTICE_SETS.length} 个 / 题目 ${QUESTIONS.length} 道 / 学段 ${STAGES.length} 个 / 册次 ${BOOKS.length} 个`);
});
