// 系统注册码编解码（与同系列项目保持同一格式）
// 格式：GKL1.<base64url(iv)>.<base64url(ciphertext)>.<base64url(hmac)>
// 算法：HMAC-SHA256 派生密钥 + AES-256-CBC/PKCS7 + HMAC-SHA256（Encrypt-then-MAC）
import crypto from 'node:crypto';

export const LICENSE_PREFIX = 'GKL1';
export const LICENSE_PLAN = 'VIP（AI助学）';
export const LICENSE_CONTACT = Object.freeze({ name: '乐呵', phones: ['13520011319', '17611186113'] });
export const LICENSE_REQUIRED_MESSAGE = '请联系项目作者（乐呵，13520011319、17611186113）获取注册码';

// 本机授权校验用的固定值；与同系列项目保持一致
const SHARED_SECRET = '1fe7d0dcccb249d9e814b4a95e075a119d85efa03e2f157d33404bdae61996ee';

function hmac(key, data) { return crypto.createHmac('sha256', key).update(data).digest(); }
function encKey() { return hmac(Buffer.from(SHARED_SECRET, 'utf8'), 'gk-license-v1:enc'); }
function macKey() { return hmac(Buffer.from(SHARED_SECRET, 'utf8'), 'gk-license-v1:mac'); }
function b64url(buf) { return Buffer.from(buf).toString('base64url'); }
function fromB64url(s) {
  if (typeof s !== 'string' || !/^[A-Za-z0-9_-]+$/.test(s)) throw new Error('非法 base64url 字段');
  return Buffer.from(s, 'base64url');
}
function safeEqual(a, b) {
  if (!Buffer.isBuffer(a) || !Buffer.isBuffer(b) || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function todayLocal(d = new Date()) {
  const y = d.getFullYear(); const m = String(d.getMonth() + 1).padStart(2, '0'); const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
export function isDateStr(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}
function dayNumber(s) { const [y, m, d] = s.split('-').map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 86400000); }
export function daysLeft(exp, today = todayLocal()) { return dayNumber(exp) - dayNumber(today); }
export function formatCnDate(exp) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(exp || ''));
  return m ? `${m[1]}年${m[2]}月${m[3]}日` : '';
}
export function maskKey(key) {
  const s = String(key || ''); if (!s) return '';
  if (s.length <= 10) return `${s.slice(0, 2)}••••${s.slice(-2)}`;
  return `${s.slice(0, 5)}••••${s.slice(-4)}`;
}

/** 生成注册码（仅用于测试或本地校验；正式注册码由项目作者的授权工具生成） */
export function encryptLicense({ key, exp, note = '', issuedAt, version = 1 }) {
  const k = String(key || '').trim();
  if (k.length < 10 || /\s/.test(k)) throw new Error('注册码内容无效');
  if (!isDateStr(exp)) throw new Error('授权期限格式应为 YYYY-MM-DD');
  const payload = { v: version, k, e: exp, i: issuedAt || todayLocal(), n: String(note || '').slice(0, 60) };
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', encKey(), iv);
  const ct = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()]);
  const body = `${LICENSE_PREFIX}.${b64url(iv)}.${b64url(ct)}`;
  return `${body}.${b64url(hmac(macKey(), body))}`;
}

export function decryptLicense(code) {
  try {
    const clean = String(code || '').replace(/\s+/g, '');
    if (!clean) return { ok: false, error: '请输入注册码' };
    const parts = clean.split('.');
    if (parts.length !== 4 || parts[0] !== LICENSE_PREFIX) return { ok: false, error: '注册码格式无效（应以 GKL1. 开头，共 4 段）' };
    const body = `${parts[0]}.${parts[1]}.${parts[2]}`;
    const mac = fromB64url(parts[3]);
    if (!safeEqual(mac, hmac(macKey(), body))) return { ok: false, error: '注册码校验失败（内容被截断、改字或不是本工具生成）' };
    const iv = fromB64url(parts[1]);
    if (iv.length !== 16) return { ok: false, error: '注册码格式无效（IV 长度错误）' };
    const ct = fromB64url(parts[2]);
    const decipher = crypto.createDecipheriv('aes-256-cbc', encKey(), iv);
    const plain = Buffer.concat([decipher.update(ct), decipher.final()]).toString('utf8');
    const payload = JSON.parse(plain);
    if (!payload || payload.v !== 1 || typeof payload.k !== 'string' || payload.k.length < 10 || !isDateStr(payload.e)) return { ok: false, error: '注册码内容无效' };
    return { ok: true, payload: { v: payload.v, k: payload.k, e: payload.e, i: payload.i || '', n: payload.n || '' } };
  } catch { return { ok: false, error: '注册码解析失败（内容损坏或格式不正确）' }; }
}

export function evaluateLicensePayload(payload, today = todayLocal()) {
  if (!payload || payload.v !== 1 || typeof payload.k !== 'string' || payload.k.length < 10 || !isDateStr(payload.e)) return { valid: false, reason: 'invalid', daysLeft: 0 };
  const left = daysLeft(payload.e, today);
  if (left < 0) return { valid: false, reason: 'expired', daysLeft: left };
  return { valid: true, reason: 'ok', daysLeft: left };
}
export function activationMessage(exp) { return `恭喜系统授权成功！${LICENSE_PLAN}延续至${formatCnDate(exp)}`; }
export function licenseRequiredPayload(status) {
  return { ok: false, code: 'LICENSE_REQUIRED', error: LICENSE_REQUIRED_MESSAGE, message: LICENSE_REQUIRED_MESSAGE, contact: LICENSE_CONTACT, license: status };
}
