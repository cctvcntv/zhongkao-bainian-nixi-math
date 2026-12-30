// 数据层：SQLite 建表、本地多用户与鉴权、用户偏好、初中数学内容资产加载
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { normalizeStage, STAGES, defaultBookForStage, normalizeBook } from './stages.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, '..');
export const DATA_DIR = path.join(ROOT, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

export const DB_PATH = process.env.APP_DB_PATH || path.join(DATA_DIR, 'app.db');
export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');

export const readJson = (name, fallback) => {
  try { return JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), 'utf8')); } catch { return fallback; }
};

/** 读取某前缀的全部 JSON 并合并为数组（如 recite-*.json） */
function readJsonGroup(prefix, suffix = '.json') {
  const files = fs.readdirSync(DATA_DIR).filter((f) => f.startsWith(prefix) && f.endsWith(suffix)).sort();
  const out = [];
  for (const f of files) {
    const arr = readJson(f, []);
    if (Array.isArray(arr)) out.push(...arr);
  }
  return out;
}

/* ============================== 内容资产 ============================== */
export const RECITE = readJsonGroup('recite-', '.json');
export const READINGS = [...readJson('readings-a.json', []), ...readJson('readings-b.json', [])];
export const PLAYBOOKS = [
  ...readJson('playbooks.json', []),
  ...readJson('playbooks-extra.json', []),
  ...readJson('playbooks-stage.json', []),
].slice().sort((a, b) => (a.order || 0) - (b.order || 0));
export const ESSAYS = readJson('essays.json', { prompts: [], samples: [] });
export const ESSAY_PROMPTS = ESSAYS.prompts || [];
export const ESSAY_SAMPLES = ESSAYS.samples || [];
export const FEIHUA = readJson('feihua.json', []);
export const PRACTICE = readJson('practice.json', { sets: [], questions: [] });
const PRACTICE_EXTRA = readJson('practice-extra.json', { sets: [], questions: [] });
const PRACTICE_STAGE = readJson('practice-stage.json', { sets: [], questions: [] });
const PRACTICE_SET_MAP = new Map();
for (const s of [...(PRACTICE.sets || []), ...(PRACTICE_EXTRA.sets || []), ...(PRACTICE_STAGE.sets || [])]) PRACTICE_SET_MAP.set(s.id, s);
export const PRACTICE_SETS = [...PRACTICE_SET_MAP.values()];
export const QUESTIONS = [...(PRACTICE.questions || []), ...(PRACTICE_EXTRA.questions || []), ...(PRACTICE_STAGE.questions || [])];
export const SYLLABUS = readJson('syllabus.json', { modules: [], points: [] });
export const POEMS = readJson('syllabus-poems.json', []);
export const METHODS = readJson('methods.json', { principles: [], methods: [], weekly: [] });
export const MINDSET = readJson('mindset.json', { cards: [], talks: [] });

export const RECITE_MAP = new Map(RECITE.map((it) => [it.id, it]));
export const READING_MAP = new Map(READINGS.map((r) => [r.id, r]));
export const PLAYBOOK_MAP = new Map(PLAYBOOKS.map((p) => [p.id, p]));
export const PROMPT_MAP = new Map(ESSAY_PROMPTS.map((p) => [p.id, p]));
export const SAMPLE_MAP = new Map(ESSAY_SAMPLES.map((s) => [s.id, s]));
export const SET_MAP = new Map(PRACTICE_SETS.map((s) => [s.id, s]));
export const QUESTION_MAP = new Map(QUESTIONS.map((q) => [q.id, q]));

// 10 类公式卡：按初中数学知识形态分类——公式、概念、几何模型、易错陷阱、常用结论、思想方法、数学史、应用模型、速算、解题方法
export const RECITE_KINDS = [
  { id: 'gongshi', name: '公式定理', desc: '核心公式与定理，一字不差', icon: 'ScrollText' },
  { id: 'gainian', name: '概念定义', desc: '定义、性质与判定条件', icon: 'BookA' },
  { id: 'jielun', name: '常用结论', desc: '二级结论，选填提速', icon: 'GitBranch' },
  { id: 'moxing', name: '几何模型', desc: '手拉手、一线三垂直等', icon: 'Library' },
  { id: 'yicuo', name: '易错陷阱', desc: '符号、漏解、条件遗漏', icon: 'Landmark' },
  { id: 'sixiang', name: '思想方法', desc: '数形结合、分类讨论', icon: 'Sparkles' },
  { id: 'fangfa', name: '解题方法', desc: '五步法、待定系数…', icon: 'BookMarked' },
  { id: 'yingyong', name: '应用模型', desc: '行程、工程、利润模型', icon: 'SpellCheck' },
  { id: 'jisuan', name: '速算技巧', desc: '凑整、简算与估算', icon: 'PenTool' },
  { id: 'shihua', name: '数学史话', desc: '九章算术、勾股弦图', icon: 'Feather' },
];

/* ============================== 用户偏好 ============================== */
export const USER_DEFAULTS = {
  user_name: '同学',
  exam_date: '2027-06-16',
  daily_minutes: '30',
  target_score: '96',
  new_per_day: '6',
  stage: 'g3',
  book: '9a',
  province: '',
};
export const DEFAULT_USER = { username: 'student', password: '123456', displayName: '同学', stage: 'g3' };

/** 校验注册/设置时提交的学段 */
export function resolveStageInput(stage) {
  const st = String(stage || '').trim();
  if (!st) return 'g3';
  if (!STAGES.includes(st)) throw new Error('请选择你现在的学段（小初衔接 / 初一 / 初二 / 初三）');
  return normalizeStage(st);
}

export function getUserPrefs(userId) {
  const out = { ...USER_DEFAULTS };
  for (const row of db.prepare('SELECT key,value FROM user_prefs WHERE user_id=?').all(userId)) {
    if (row.key in out) out[row.key] = row.value;
  }
  return out;
}
export function setUserPref(userId, key, value) {
  db.prepare('INSERT INTO user_prefs(user_id,key,value) VALUES(?,?,?) ON CONFLICT(user_id,key) DO UPDATE SET value=excluded.value').run(userId, key, String(value));
}

/* ============================== 密码与令牌 ============================== */
function hashPassword(password, salt) { return crypto.scryptSync(String(password), salt, 32).toString('hex'); }

export function createUser({ username, password, displayName = '', stage = '' }) {
  const uname = String(username || '').trim().toLowerCase();
  if (!/^[a-zA-Z0-9_\u4e00-\u9fa5]{2,20}$/.test(uname)) throw new Error('用户名需为 2–20 位字母、数字、下划线或中文');
  if (String(password || '').length < 6) throw new Error('密码至少 6 位');
  if (db.prepare('SELECT id FROM users WHERE username=?').get(uname)) throw new Error('用户名已存在，换一个试试');
  const stageInput = resolveStageInput(stage);
  const bookInput = normalizeBook(stageInput, stageInput === 'g3' ? '9a' : defaultBookForStage(stageInput));
  const salt = crypto.randomBytes(12).toString('hex');
  const now = new Date().toISOString();
  const info = db.prepare('INSERT INTO users(username,display_name,password_hash,stage,created_at) VALUES(?,?,?,?,?)')
    .run(uname, String(displayName || uname).slice(0, 20), `${salt}:${hashPassword(password, salt)}`, stageInput, now);
  const id = Number(info.lastInsertRowid);
  for (const [k, v] of Object.entries({
    ...USER_DEFAULTS, user_name: String(displayName || username).slice(0, 20), stage: stageInput, book: bookInput,
  })) setUserPref(id, k, v);
  return getUserById(id);
}

export function verifyUser(username, password) {
  const uname = String(username || '').trim().toLowerCase();
  const row = db.prepare('SELECT * FROM users WHERE username=?').get(uname);
  if (!row) return null;
  const [salt, hash] = String(row.password_hash || '').split(':');
  if (!salt || !hash) return null;
  const test = hashPassword(password, salt);
  const a = Buffer.from(test, 'hex'); const b = Buffer.from(hash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  db.prepare('UPDATE users SET last_login_at=? WHERE id=?').run(new Date().toISOString(), row.id);
  return row;
}

export function getUserById(id) {
  const row = db.prepare('SELECT id, username, display_name, stage, created_at, last_login_at FROM users WHERE id=?').get(Number(id));
  if (!row) return null;
  const prefs = getUserPrefs(row.id);
  const stage = normalizeStage(prefs.stage || row.stage || 'g3');
  return { id: row.id, username: row.username, displayName: row.display_name || row.username, stage, province: prefs.province || '', createdAt: row.created_at, lastLoginAt: row.last_login_at, prefs };
}
export function publicUser(user) {
  if (!user) return null;
  return { id: user.id, username: user.username, displayName: user.displayName, stage: user.stage || 'g3', prefs: user.prefs };
}
export function createToken(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  db.prepare('INSERT INTO auth_tokens(token,user_id,created_at,expires_at) VALUES(?,?,?,?)').run(token, userId, new Date(now).toISOString(), new Date(now + 30 * 86400000).toISOString());
  return token;
}
export function getUserIdByToken(token) {
  if (!token) return null;
  const row = db.prepare('SELECT user_id, expires_at FROM auth_tokens WHERE token=?').get(token);
  if (!row) return null;
  if (row.expires_at && row.expires_at < new Date().toISOString()) { db.prepare('DELETE FROM auth_tokens WHERE token=?').run(token); return null; }
  return row.user_id;
}
export function deleteToken(token) { if (token) db.prepare('DELETE FROM auth_tokens WHERE token=?').run(token); }
export function changePassword(userId, oldPassword, newPassword) {
  const row = db.prepare('SELECT * FROM users WHERE id=?').get(userId);
  if (!row) throw new Error('用户不存在');
  const [salt, hash] = String(row.password_hash || '').split(':');
  const a = Buffer.from(hashPassword(oldPassword, salt), 'hex'); const b = Buffer.from(hash || '', 'hex');
  if (!a.length || a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw new Error('原密码不正确');
  if (String(newPassword || '').length < 6) throw new Error('新密码至少 6 位');
  const ns = crypto.randomBytes(12).toString('hex');
  db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(`${ns}:${hashPassword(newPassword, ns)}`, userId);
  db.prepare('DELETE FROM auth_tokens WHERE user_id=?').run(userId);
}

/* ============================== 建表 ============================== */
const DDL = [
  `CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL, display_name TEXT DEFAULT '', password_hash TEXT NOT NULL, stage TEXT DEFAULT 'g3', created_at TEXT, last_login_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS user_prefs (user_id INTEGER NOT NULL, key TEXT NOT NULL, value TEXT, PRIMARY KEY(user_id, key))`,
  `CREATE TABLE IF NOT EXISTS auth_tokens (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, created_at TEXT, expires_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS daily (user_id INTEGER NOT NULL, date TEXT NOT NULL, xp INTEGER DEFAULT 0, rec_new INTEGER DEFAULT 0, rec_review INTEGER DEFAULT 0, readings INTEGER DEFAULT 0, practice INTEGER DEFAULT 0, essays INTEGER DEFAULT 0, minutes INTEGER DEFAULT 0, correct INTEGER DEFAULT 0, total INTEGER DEFAULT 0, PRIMARY KEY(user_id, date))`,
  `CREATE TABLE IF NOT EXISTS activity (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, date TEXT NOT NULL, kind TEXT, ref TEXT, correct INTEGER DEFAULT 0, duration_ms INTEGER DEFAULT 0, hour INTEGER DEFAULT 0, created_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS item_memory (user_id INTEGER NOT NULL, item_id TEXT NOT NULL, state TEXT DEFAULT 'new', stability REAL DEFAULT 0, difficulty REAL DEFAULT 5, reps INTEGER DEFAULT 0, lapses INTEGER DEFAULT 0, interval_days REAL DEFAULT 0, due_at TEXT, last_review_at TEXT, last_rating INTEGER DEFAULT 0, created_at TEXT, updated_at TEXT, PRIMARY KEY(user_id, item_id))`,
  `CREATE TABLE IF NOT EXISTS reading_attempts (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, reading_id TEXT NOT NULL, score INTEGER DEFAULT 0, total INTEGER DEFAULT 0, duration_ms INTEGER DEFAULT 0, answers_json TEXT, finished_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS practice_attempts (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, set_id TEXT NOT NULL, score INTEGER DEFAULT 0, total INTEGER DEFAULT 0, duration_ms INTEGER DEFAULT 0, answers_json TEXT, detail_json TEXT, created_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS essay_attempts (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, sample_id TEXT NOT NULL, words INTEGER DEFAULT 0, content TEXT, created_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS plan_tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, date TEXT NOT NULL, kind TEXT, title TEXT, subtitle TEXT DEFAULT '', minutes INTEGER DEFAULT 10, target_count INTEGER DEFAULT 1, href TEXT DEFAULT '/', priority INTEGER DEFAULT 2, done INTEGER DEFAULT 0, source TEXT DEFAULT 'adaptive', created_at TEXT, completed_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS feihua_sessions (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, char TEXT, score INTEGER DEFAULT 0, lines INTEGER DEFAULT 0, duration_ms INTEGER DEFAULT 0, created_at TEXT)`,
  // 专注自习室：番茄钟记录 + 陪学宠物成长（初中生外部动机与陪伴感）
  `CREATE TABLE IF NOT EXISTS pet (user_id INTEGER PRIMARY KEY, name TEXT DEFAULT '小墨', xp INTEGER DEFAULT 0, total_sessions INTEGER DEFAULT 0, total_minutes INTEGER DEFAULT 0, last_focus_date TEXT, updated_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS focus_sessions (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, minutes INTEGER, mode TEXT DEFAULT 'focus', ref TEXT, created_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)`,
  `CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT)`,
];
for (const sql of DDL) db.exec(sql);
// 旧库迁移：补充 users.stage 列（高考版沿用 region 列，中考版改为 stage）
try {
  const cols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
  if (!cols.includes('stage')) db.exec("ALTER TABLE users ADD COLUMN stage TEXT DEFAULT 'g3'");
} catch { /* ignore */ }
db.exec('CREATE INDEX IF NOT EXISTS idx_activity_user_date ON activity(user_id, date)');
db.exec('CREATE INDEX IF NOT EXISTS idx_itemmem_user_due ON item_memory(user_id, due_at)');

export function getSetting(key) {
  const row = db.prepare('SELECT value FROM settings WHERE key=?').get(String(key));
  return row ? row.value : '';
}
export function setSetting(key, value) {
  db.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(String(key), String(value));
}

export function initDefaultUser() {
  const exists = db.prepare('SELECT id FROM users WHERE username=?').get(DEFAULT_USER.username);
  if (!exists) {
    try { createUser(DEFAULT_USER); } catch { /* ignore */ }
  } else {
    const uid = exists.id;
    const prefs = getUserPrefs(uid);
    if (!prefs.stage) setUserPref(uid, 'stage', 'g3');
    setUserPref(uid, 'book', normalizeBook(prefs.stage || 'g3', prefs.book));
  }
}

export function resetUserData(uid) {
  for (const t of ['item_memory', 'daily', 'activity', 'reading_attempts', 'practice_attempts', 'essay_attempts', 'plan_tasks', 'feihua_sessions', 'focus_sessions', 'pet']) {
    db.prepare(`DELETE FROM ${t} WHERE user_id=?`).run(uid);
  }
}
