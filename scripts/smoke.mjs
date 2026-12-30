// 冒烟测试：启动临时数据库与独立端口，校验内容资产、学段与册次进度闸门、学习闭环与关键接口
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.SMOKE_PORT) || 8798;
const dbPath = path.join(os.tmpdir(), `zhongkao-math-smoke-${Date.now()}.db`);
const base = `http://127.0.0.1:${port}`;

let pass = 0; let fail = 0;
const ok = (name) => { pass += 1; console.log(`  ✓ ${name}`); };
const bad = (name, detail) => { fail += 1; console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`); };
function expect(name, cond, detail) { cond ? ok(name) : bad(name, detail); }

const child = spawn(process.execPath, ['--no-warnings', 'server/index.js'], {
  cwd: root, env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', APP_DB_PATH: dbPath }, stdio: ['ignore', 'pipe', 'pipe'],
});
child.stderr.on('data', (d) => { const s = String(d); if (!/ExperimentalWarning/.test(s)) process.stdout.write(`[server] ${s}`); });

async function waitUp() {
  for (let i = 0; i < 60; i += 1) {
    try { const r = await fetch(`${base}/api/health`); if (r.ok) return r.json(); } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('服务未在 15 秒内启动');
}

function client() {
  let cookie = '';
  return async (p, opts = {}) => {
    const r = await fetch(base + p, { ...opts, headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}), ...(opts.headers || {}) } });
    const sc = r.headers.getSetCookie?.() || [];
    if (sc.length) cookie = sc.map((c) => c.split(';')[0]).join('; ');
    const text = await r.text();
    let body; try { body = JSON.parse(text); } catch { body = { raw: text.slice(0, 200) }; }
    return { status: r.status, body };
  };
}

const BOOK_RANK = { qc: 0, '7a': 1, '7b': 2, '8a': 3, '8b': 4, '9a': 5, '9b': 6 };
const rank = (b) => BOOK_RANK[b] ?? 99;

try {
  const health = await waitUp();
  console.log('\n【内容资产】');
  expect('公式卡 ≥ 100 张', health.recite >= 100, `当前 ${health.recite}`);
  expect('四学段齐全', health.stages === 4, `当前 ${health.stages}`);
  expect('教材册次齐全（小初衔接 + 七上至九下）', health.books === 7, `当前 ${health.books}`);
  expect('每日精讲 ≥ 6 篇', health.readings >= 6, `当前 ${health.readings}`);
  expect('题型攻略 ≥ 12 个', health.playbooks >= 12, `当前 ${health.playbooks}`);
  expect('知识点 30–40 个', health.syllabusPoints >= 30 && health.syllabusPoints <= 40, `当前 ${health.syllabusPoints}`);
  expect('公式定理清单 ≥ 90 条', health.poems >= 90, `当前 ${health.poems}`);
  expect('题库 ≥ 90 道', health.questions >= 90, `当前 ${health.questions}`);
  expect('每日一练为 6 题（适配初中注意力）', health.dailyCount === 6);
  expect('学习方法 ≥ 8 个', health.methods >= 8, `当前 ${health.methods}`);
  expect('心态卡片 ≥ 6 张', health.mindset >= 6, `当前 ${health.mindset}`);

  const api = client();
  console.log('\n【鉴权与默认进度】');
  const login = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ username: 'student', password: '123456' }) });
  expect('默认账号可登录', login.status === 200 && !!login.body.user);
  expect('默认学段为初三', login.body.user?.stage === 'g3', login.body.user?.stage);
  const settings0 = await api('/api/settings');
  expect('默认册次为九上', settings0.body.book === '9a', settings0.body.book);
  const wrong = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ username: 'student', password: 'bad' }) });
  expect('错误密码被拒绝', wrong.status === 400);

  console.log('\n【今日四环】');
  const today = await api('/api/today');
  expect('今日接口可用', today.status === 200);
  expect('四环齐全', (today.body.rings || []).length === 4);
  expect('今日一练为 6 题', (today.body.rings || []).find((r) => r.kind === 'practice')?.subtitle?.includes('6 题'));
  expect('返回学段结构与当前册次', !!today.body.summary?.structureText && today.body.summary?.book === '9a');
  expect('返回专注自习室状态', !!today.body.focus?.pet);
  expect('今日推荐精讲/攻略/规范解答均存在', !!today.body.todayReading?.book && !!today.body.todayPlaybook?.id && !!today.body.todaySample?.id);

  console.log('\n【公式卡与学段投放】');
  const meta = await api('/api/recite/meta');
  const kinds = (meta.body.kinds || []).map((k) => k.id);
  expect('10 类公式卡', kinds.length === 10, kinds.join(','));
  expect('含公式定理 gongshi', kinds.includes('gongshi'));
  const recList = await api('/api/recite?limit=1');
  expect('小初衔接可用公式卡 ≥ 20 张', (recList.body.counts?.byStage?.chu?.total || 0) >= 20, `当前 ${recList.body.counts?.byStage?.chu?.total}`);
  expect('初三账号公式馆只含已学册次（≤ 九上）', (recList.body.items || []).every((i) => rank(i.book) <= rank('9a')));
  const queue = await api('/api/study/queue?mode=new&limit=5');
  const first = queue.body.items?.[0]?.item;
  expect('新记队列可用', !!first);
  const rev = await api(`/api/recite/${first.id}/review`, { method: 'POST', body: JSON.stringify({ rating: 3, responseMs: 3200 }) });
  expect('复习评分成功', rev.status === 200 && !!rev.body.memory);

  const reg = await api('/api/auth/register', { method: 'POST', body: JSON.stringify({ username: `smoke_chu_${Date.now() % 100000}`, password: '123456', displayName: '小初', stage: 'chu' }) });
  expect('可注册小初衔接账号', reg.status === 200 && reg.body.user?.stage === 'chu');
  const chuQueue = await api('/api/study/queue?mode=new&limit=5');
  expect('小初衔接队列只含小初衔接内容', (chuQueue.body.items || []).every((x) => x.item.book === 'qc'), (chuQueue.body.items || []).map((x) => x.item.book).join(','));
  const chuPb = await api('/api/playbooks');
  expect('小初衔接看不到初三专属攻略', (chuPb.body.playbooks || []).filter((p) => p.forStage).every((p) => p.ownerStage !== 'g3' || p.isCommon));
  const blocked = await api('/api/practice/sets/pb-g3');
  expect('跨学段专项被拦截（404）', blocked.status === 404);
  const badStage = await api('/api/settings', { method: 'PUT', body: JSON.stringify({ stage: 'gaokao' }) });
  expect('非法学段被拒绝', badStage.status === 400);
  const badBook = await api('/api/settings', { method: 'PUT', body: JSON.stringify({ stage: 'chu', book: '9b' }) });
  expect('册次与学段不匹配被拒绝', badBook.status === 400);

  console.log('\n【册次进度闸门（不超前）】');
  const reg1 = await api('/api/auth/register', { method: 'POST', body: JSON.stringify({ username: `smoke_g1_${Date.now() % 100000}`, password: '123456', displayName: '初一', stage: 'g1' }) });
  expect('可注册初一账号（默认七上）', reg1.status === 200 && reg1.body.user?.stage === 'g1');
  const s1 = await api('/api/settings');
  expect('初一默认册次为七上', s1.body.book === '7a', s1.body.book);
  const daily7a = await api('/api/practice/sets/set-daily');
  const q7a = daily7a.body.questions || [];
  expect('七上每日一练 6 题且全部 ≤ 七上', q7a.length === 6 && q7a.every((q) => rank(q.book) <= rank('7a')), q7a.map((q) => q.book).join(','));
  const syncFuture = await api('/api/practice/sets/sync-8a');
  expect('八上同步专项对七上账号未解锁（404）', syncFuture.status === 404);
  const readFuture = await api('/api/readings/read-8b-linear');
  expect('八下精讲对七上账号未解锁（404）', readFuture.status === 404);
  const reciteFuture = await api('/api/recite/8a-gongshi-quandeng');
  expect('八上公式卡对七上账号未解锁（404）', reciteFuture.status === 404);
  const pbFuture = await api('/api/playbooks/pb-quandeng');
  expect('八上攻略对七上账号未解锁（404）', pbFuture.status === 404);
  const syl7a = await api('/api/syllabus');
  expect('七上知识点地图只含 ≤ 七上的知识点', (syl7a.body.points || []).length >= 4 && (syl7a.body.points || []).every((p) => rank(p.book) <= rank('7a')), `${(syl7a.body.points || []).map((p) => p.book).join(',')}`);
  const rd7a = await api('/api/readings');
  expect('七上精讲列表只含 ≤ 七上的精讲', (rd7a.body.readings || []).length >= 2 && (rd7a.body.readings || []).every((r) => rank(r.book) <= rank('7a')));
  const pb7a = await api('/api/playbooks');
  expect('七上攻略列表只含 ≤ 七上的攻略', (pb7a.body.playbooks || []).length >= 3 && (pb7a.body.playbooks || []).every((p) => rank(p.book) <= rank('7a')));
  const set7b = await api('/api/settings', { method: 'PUT', body: JSON.stringify({ book: '7b' }) });
  expect('可切换到七下册次', set7b.status === 200 && set7b.body.book === '7b');
  const sync7b = await api('/api/practice/sets/sync-7b');
  expect('七下同步专项切换后解锁', sync7b.status === 200 && (sync7b.body.questions || []).length >= 10);
  const daily7b = await api('/api/practice/sets/set-daily');
  expect('七下每日一练全部 ≤ 七下', (daily7b.body.questions || []).every((q) => rank(q.book) <= rank('7b')));
  const syl7b = await api('/api/syllabus');
  expect('七下知识点地图包含七下章节', (syl7b.body.points || []).some((p) => p.book === '7b'));
  const relogin = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ username: 'student', password: '123456' }) });
  expect('切回默认初三账号继续验证全量内容', relogin.status === 200 && relogin.body.user?.stage === 'g3');

  console.log('\n【练习与判分】');
  const daily = await api('/api/practice/sets/set-daily');
  const qs = daily.body.questions || [];
  expect('每日一练取到 6 题', qs.length === 6, `当前 ${qs.length}`);
  const answers = {};
  for (const q of qs) {
    if (q.type === 'choice') answers[q.id] = { choice: q.answer };
    else if (q.type === 'fill') answers[q.id] = { text: q.answerText };
    else answers[q.id] = { self: true, text: q.answerText };
  }
  const sub = await api('/api/practice/sets/set-daily/submit', { method: 'POST', body: JSON.stringify({ answers, questionIds: qs.map((q) => q.id), durationMs: 90000 }) });
  expect('提交判分成功', sub.status === 200 && typeof sub.body.score === 'number');
  expect('解答题答案不在作答前泄露', qs.every((q) => q.type !== 'choice' || q.answer === undefined));

  console.log('\n【精讲 / 压轴 / 攻略 / 地图】');
  const rdList = await api('/api/readings');
  expect('精讲列表可用', (rdList.body.readings || []).length >= 6, `当前 ${(rdList.body.readings || []).length}`);
  const rd = await api('/api/readings/read-7a-equation');
  expect('精讲详情含变式检测', rd.status === 200 && (rd.body.reading?.quiz || []).length >= 2);
  expect('未作答时不泄露答案', (rd.body.reading.quiz || []).every((q) => q.answer === undefined));
  const rsub = await api('/api/readings/read-7a-equation/submit', { method: 'POST', body: JSON.stringify({ answers: [1, 1, 0], durationMs: 120000 }) });
  expect('精讲提交判分', rsub.status === 200 && rsub.body.score === 3, JSON.stringify(rsub.body).slice(0, 120));
  const essays = await api('/api/essays');
  expect('压轴规范解答含范文', (essays.body.samples || []).length >= 3);
  expect('压轴题型列表只含已学册次（≤ 九上）', (essays.body.prompts || []).every((p) => rank(p.book) <= rank('9a')) && (essays.body.samples || []).every((s) => rank(s.book) <= rank('9a')));
  const pb = await api('/api/playbooks/pb-shuyushi');
  expect('数与式攻略含解题模板', pb.status === 200 && (pb.body.playbook?.templates || []).length >= 1);
  const syl = await api('/api/syllabus');
  const sylPoints = (syl.body.modules || []).reduce((a, m) => a + (m.points || []).length, 0);
  expect('知识点地图可用', syl.status === 200 && sylPoints >= 20, `当前 ${sylPoints} 个知识点`);
  expect('知识点掌握度由真实记录计算', typeof syl.body.summary?.passed === 'number');
  const chNo = (s) => { const m = String(s || '').match(/第(\d+)/); return m ? Number(m[1]) : 999; };
  expect('知识点按教材册次与章节排序', (syl.body.points || []).every((p, i, arr) => i === 0 || rank(arr[i - 1].book) < rank(p.book) || (rank(arr[i - 1].book) === rank(p.book) && chNo(arr[i - 1].chapter) <= chNo(p.chapter))));

  console.log('\n【习惯与心态】');
  const focus = await api('/api/focus', { method: 'POST', body: JSON.stringify({ minutes: 25, mode: 'focus' }) });
  expect('专注记录成功', focus.status === 200 && focus.body.focus.pet.xp > 0);
  expect('宠物经验随专注增长', focus.body.focus.pet.totalMinutes === 25);
  expect('宠物形态索引与 4 阶段进化路线', focus.body.focus.pet.stageIndex === 0 && (focus.body.focus.pet.stages || []).length === 4);
  expect('学习方法含学段方案', !!(await api('/api/methods')).body.stagePlans?.g3);
  expect('心态卡片可用', (await api('/api/mindset')).body.cards.length >= 6);
  const speed = await api('/api/feihua/record', { method: 'POST', body: JSON.stringify({ char: '速算', score: 80, lines: 8, durationMs: 30000 }) });
  expect('速算记录成功', speed.status === 200 && speed.body.xpEarned > 0);

  console.log('\n【数据闭环】');
  const stats = await api('/api/stats');
  expect('学情画像可用', stats.status === 200 && stats.body.skills?.length === 6);
  expect('六维名称适配初中数学', stats.body.skills.map((s) => s.name).join('/').includes('图形与几何') && stats.body.skills.map((s) => s.name).join('/').includes('数与式'));
  expect('预估分为 120 分制', stats.body.estimated <= 120);
  expect('学情画像含公式清单覆盖', !!stats.body.poems && typeof stats.body.poems.total === 'number');
  const plan = await api('/api/plan');
  expect('计划包含今日任务', (plan.body.todayTasks || []).length >= 3);
  const exp = await fetch(`${base}/api/export`, { headers: { cookie: '' } });
  expect('导出接口需登录', exp.status === 401);

  console.log(`\n结果：通过 ${pass} 项，失败 ${fail} 项`);
  process.exitCode = fail ? 1 : 0;
} catch (e) {
  console.error('冒烟测试异常：', e.message);
  process.exitCode = 1;
} finally {
  child.kill();
  await new Promise((r) => setTimeout(r, 600));
  for (const f of [dbPath, `${dbPath}-wal`, `${dbPath}-shm`]) { try { fs.rmSync(f, { force: true }); } catch { /* ignore */ } }
}
