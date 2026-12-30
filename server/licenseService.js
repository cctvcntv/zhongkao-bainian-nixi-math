// 系统授权状态读取（从全局 settings 表读取授权记录并通过 license.js 校验）
import { getSetting } from './db.js';
import { decryptLicense, evaluateLicensePayload, formatCnDate, LICENSE_PLAN, maskKey } from './license.js';

export function getLicenseStatus() {
  const empty = { active: false, reason: 'missing', exp: '', expCn: '', daysLeft: 0, plan: LICENSE_PLAN, note: '', apiKey: '', keyMasked: '' };
  const code = getSetting('license_code') || '';
  if (!code) return empty;
  const dec = decryptLicense(code);
  if (!dec.ok) return { ...empty, reason: 'invalid' };
  const p = dec.payload;
  const ev = evaluateLicensePayload(p);
  return {
    active: ev.valid, reason: ev.reason, exp: p.e, expCn: formatCnDate(p.e), daysLeft: ev.daysLeft,
    plan: LICENSE_PLAN, note: p.n || '', apiKey: p.k, keyMasked: maskKey(p.k),
  };
}

/** 给前端的授权状态：不包含任何敏感凭据、注册码与备注 */
export function publicLicenseStatus(status = getLicenseStatus()) {
  return {
    active: !!status.active, reason: status.reason, exp: status.exp || '', expCn: status.expCn || '',
    daysLeft: Number(status.daysLeft) || 0, plan: status.plan || LICENSE_PLAN,
    activatedAt: status.active ? (getSetting('license_activated_at') || '') : '',
  };
}
