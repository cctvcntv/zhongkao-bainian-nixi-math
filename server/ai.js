// DeepSeek（OpenAI 兼容）接入：授权读取、流式对话、JSON 生成、初中数学学习提示词
import { getLicenseStatus } from './licenseService.js';
import { LICENSE_REQUIRED_MESSAGE } from './license.js';

export function llmBaseUrl() { return (process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com').replace(/\/$/, ''); }
export function getLlmConfig() {
  const st = getLicenseStatus();
  return { provider: 'deepseek', baseUrl: llmBaseUrl(), model: 'deepseek-chat', apiKey: st.active ? st.apiKey : '' };
}
function endpoint(baseUrl) { return baseUrl.endsWith('/chat/completions') ? baseUrl : `${baseUrl}/chat/completions`; }

async function chatWithConfig(cfg, messages, { json = false, maxTokens = 3000, temperature = 0.4, timeoutMs = 120000 } = {}) {
  if (!cfg.apiKey) throw new Error(`尚未授权：${LICENSE_REQUIRED_MESSAGE}`);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const body = { model: cfg.model, messages, temperature, max_tokens: maxTokens, stream: false };
    if (json) body.response_format = { type: 'json_object' };
    const r = await fetch(endpoint(cfg.baseUrl), { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${cfg.apiKey}` }, body: JSON.stringify(body), signal: ctrl.signal });
    if (!r.ok) { const t = await r.text().catch(() => ''); throw new Error(`大模型接口返回 ${r.status}：${t.slice(0, 200)}`); }
    const j = await r.json();
    return j.choices?.[0]?.message?.content ?? '';
  } finally { clearTimeout(timer); }
}
export async function llmChat(messages, opts = {}) { return chatWithConfig(getLlmConfig(), messages, opts); }

export function parseJsonLoose(text) {
  let t = String(text || '').trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  try { return JSON.parse(t); } catch { /* continue */ }
  const s = t.indexOf('{'); const e = t.lastIndexOf('}');
  const body = s >= 0 && e > s ? t.slice(s, e + 1) : t;
  try { return JSON.parse(body); } catch { /* continue */ }
  try { return JSON.parse(body.replace(/\\(?!["\\/bfnrtu])/g, '\\\\')); } catch { /* continue */ }
  throw new Error('大模型返回的不是合法 JSON');
}
export async function llmJson(messages, opts = {}) { return parseJsonLoose(await llmChat(messages, { ...opts, json: true })); }

export async function llmStream(res, messages, { maxTokens = 2048, temperature = 0.5 } = {}) {
  const cfg = getLlmConfig();
  res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-cache, no-transform', connection: 'keep-alive', 'x-accel-buffering': 'no' });
  const send = (obj) => res.write(`data: ${JSON.stringify(obj)}\n\n`);
  if (!cfg.apiKey) { send({ error: LICENSE_REQUIRED_MESSAGE, code: 'LICENSE_REQUIRED' }); res.write('data: [DONE]\n\n'); res.end(); return; }
  const ctrl = new AbortController();
  res.on('close', () => ctrl.abort());
  try {
    const r = await fetch(endpoint(cfg.baseUrl), { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${cfg.apiKey}` }, body: JSON.stringify({ model: cfg.model, messages, temperature, max_tokens: maxTokens, stream: true }), signal: ctrl.signal });
    if (!r.ok || !r.body) { const t = await r.text().catch(() => ''); send({ error: `大模型接口返回 ${r.status}：${t.slice(0, 200)}` }); res.write('data: [DONE]\n\n'); res.end(); return; }
    const reader = r.body.getReader(); const decoder = new TextDecoder('utf-8'); let buf = '';
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split('\n'); buf = lines.pop() || '';
      for (const line of lines) {
        const s = line.trim(); if (!s.startsWith('data:')) continue;
        const payload = s.slice(5).trim(); if (payload === '[DONE]') continue;
        try { const j = JSON.parse(payload); const delta = j.choices?.[0]?.delta?.content; if (delta) send({ delta }); } catch { /* 忽略心跳 */ }
      }
    }
    res.write('data: [DONE]\n\n'); res.end();
  } catch (e) {
    if (!ctrl.signal.aborted) send({ error: e.message || '流式请求失败' });
    res.write('data: [DONE]\n\n'); res.end();
  }
}

export async function testConnectionWithKey(apiKey) {
  const cfg = { provider: 'deepseek', baseUrl: llmBaseUrl(), model: 'deepseek-chat', apiKey: String(apiKey || '').trim() };
  const started = Date.now();
  const text = await chatWithConfig(cfg, [{ role: 'user', content: '只回复四个字：连接成功' }], { maxTokens: 16, temperature: 0, timeoutMs: 30000 });
  return { ok: true, reply: text.trim(), latencyMs: Date.now() - started, model: cfg.model };
}
export async function testConnection() {
  const cfg = getLlmConfig(); const started = Date.now();
  const text = await chatWithConfig(cfg, [{ role: 'user', content: '只回复四个字：连接成功' }], { maxTokens: 16, temperature: 0, timeoutMs: 30000 });
  return { ok: true, reply: text.trim(), latencyMs: Date.now() - started, model: cfg.model };
}

/* ============================== 提示词（初中数学版） ============================== */
export function systemAssistant(stageLabel = '初三') {
  const stageNote = {
    小初衔接: '学生刚从小学升入初中（六年级暑假到初一入学）。抽象讲解要少，多用图形、生活例子和一句口诀；一次只给一个动作，句子要短。不要提中考压力。',
    初一: '学生是七年级，正在学有理数、代数式、整式加减、一元一次方程、几何图形初步（七上），以及相交线与平行线、实数、平面直角坐标系、二元一次方程组、不等式与不等式组、数据（七下）。讲解要具体，先举例子再总结方法，语气像耐心的学长。',
    初二: '学生是八年级，正在学三角形、全等三角形、轴对称、整式乘法、因式分解、分式（八上），以及二次根式、勾股定理、四边形、函数、一次函数、数据分析（八下）。可以引入证明格式，但每个术语都要用一句话解释清楚。',
    初三: '学生是九年级，正在学一元二次方程、二次函数、反比例函数、旋转、圆、直线与圆（九上），以及相似、锐角三角函数、投影与视图、随机事件的概率（九下），并进行中考复习。讲解要贴近中考评分点，给出可直接照做的步骤。',
  }[stageLabel] || '学生是九年级，正在中考复习。';
  return {
    role: 'system',
    content: `你是「百日逆袭·中考数学」的 AI 助教，兼具中考命题研究、初中数学特级教师、教育心理学与青少年心理视角，熟悉人教版（2024 版）初中数学教材与各地中考数学卷（多数地区 120 分制：选择约 30 分、填空约 18 分、解答约 72 分，部分地区 150 分制）。${stageNote}
回答要求：
1. 中文讲解，准确、具体、分步；用 Markdown 小标题与列表，公式用纯文本或 LaTeX 均可，单段不超过 4 行，避免大段理论。
2. 学生只问答案时，先用 1–2 个问题引导思考，再给完整过程；不要编造「某年某地中考真题」，不确定的题源不要写年份。
3. 讲题按「读题圈条件 → 找等量关系/辅助线 → 列式或推理 → 解 → 检验」的顺序；几何题说清辅助线怎么作、用了哪个判定；函数题提醒画草图与自变量范围；压轴题提醒分类讨论。
4. 语气温和、具体、不空洞，结尾给一句 25 字以内、今天就能做的建议。
5. 若学生流露出焦虑、自我否定，先用一句话接住情绪，再回到具体任务，不要空喊「加油」。
当前日期：${new Date().toLocaleDateString('zh-CN')}。`,
  };
}

export function promptExplainQuestion(p) {
  const opts = Array.isArray(p.options) && p.options.length
    ? `\n选项：\n${p.options.map((o, i) => `${'ABCDEFG'[i] || i}. ${o}`).join('\n')}`
    : '';
  const ans = (typeof p.answer === 'number' && Array.isArray(p.options) && p.options.length)
    ? `${'ABCDEFG'[p.answer]}: ${p.options[p.answer] ?? ''}`
    : (p.answerText || p.answer || '（见参考答案）');
  const userAns = typeof p.userAnswer === 'number' && p.userAnswer >= 0
    ? `${'ABCDEFG'[p.userAnswer]}: ${p.options?.[p.userAnswer] ?? ''}`
    : (p.userText || '（未作答或主观题自评）');
  return [
    { role: 'system', content: '你是初中数学中考命题与阅卷研究者，擅长把题目讲成初中生能听懂、能迁移的解题方法。输出用 Markdown，中文讲解；不要编造中考真题年份或出处。' },
    {
      role: 'user',
      content: `请讲解下面这道初中数学题（题型：${p.kindLabel || p.section || '综合'}；考点：${p.tags || p.skill || '综合'}）。\n\n【题干/材料】\n${String(p.stem || '').slice(0, 2500)}${opts}\n\n【参考答案】${String(ans).slice(0, 1200)}\n【学生作答】${String(userAns).slice(0, 800)}\n【已有解析】${String(p.explain || '').slice(0, 1200)}\n【对应解题模板】${String(p.template || '（无）').slice(0, 400)}\n\n请严格按以下 5 个二级标题输出（用 “## 1. 一眼看穿” 这种标题开头），总长 400–600 字：\n## 1. 一眼看穿\n这道题考什么、题眼在哪（2–3 句，用初中生听得懂的话）。\n## 2. 条件翻译与思路\n把已知条件逐条翻译成数学式子或图形标记，说明先求什么、再求什么、为什么这样想。\n## 3. 正确解答\n给出完整的关键步骤与答案；计算题写清符号与关键变形，几何题写清辅助线与判定依据，函数题写清范围与分类。\n## 4. 错项/失分点为什么错\n选择题逐项说明陷阱（符号错、条件漏、分类漏、公式记混等）；主观题说明常见失分点（跳步、不写“设”、不检验、漏解）。\n## 5. 同类题方法（模板）\n给 2–3 步可照做的步骤或口诀，配一个简短例子，再给一句今天就能做的练习建议。`,
    },
  ];
}

export function promptExplainRecite(p) {
  return [
    { role: 'system', content: '你是初中数学记忆与公式教学专家，擅长把公式、定理、概念讲成“有画面、有来龙去脉、有口诀、有考点”的公式卡，语言适合 12–15 岁学生。输出用 Markdown，中文讲解。' },
    {
      role: 'user',
      content: `请为这条初中数学公式卡生成一份更鲜活的助记讲解。\n类型：${p.kindLabel || p.kind || '公式'}；标题：${p.title || ''}\n正面（要记的内容）：${p.front || ''}\n来源：${p.source || '—'}\n提示语：${p.prompt || '—'}\n答案：${p.answer || '—'}\n已有钩子（可参考、不要照抄）：画面=${p.image || '—'}；来龙去脉=${p.story || '—'}；口诀=${p.rhyme || '—'}；考点=${p.exam || '—'}\n\n请按以下结构输出（总长 350–500 字）：\n## 1. 一眼记住\n用一句有画面感的中文说清这个公式/定理的核心内容。\n## 2. 怎么来的\n用图形、推导或生活例子解释公式为什么成立（如为联想请说明，不要编造历史）。\n## 3. 适用条件与易错点\n指出什么条件下才能用、最容易错在哪里（符号、分母、漏解、单位等）。\n## 4. 怎么用\n给一个能直接用这个公式/定理的简短例子，并写出关键一步。\n## 5. 一句话带走\n一句可直接背的口诀或总结。`,
    },
  ];
}

export function promptEssayReview(p) {
  return [
    { role: 'system', content: '你是初中数学阅卷老师与解题规范教练，熟悉中考数学解答题评分标准（步骤分、计算准确、书写规范），擅长给初中生真诚、具体、能马上改的建议。输出用 Markdown，中文。' },
    {
      role: 'user',
      content: `请点评下面这份初中生数学解答过程。\n【题目/任务】${String(p.promptText || '（未提供题目，按一般解答题点评）').slice(0, 800)}\n【学生解答】\n${String(p.essay || '').slice(0, 4500)}\n\n请按以下结构输出（总长 450–700 字）：\n## 1. 总体评价\n按 12 分制（或说明 10 分制）给出估计得分区间，用 2–3 句说明理由（先肯定思路，再指出最关键的失分点）。\n## 2. 做得好的地方\n具体引用原文 1–2 处，说明好在哪里（设元清楚、步骤完整、分类讨论等）。\n## 3. 主要问题与扣分点\n列 2–3 条，每条“问题 + 原文证据 + 修改方向”。初中数学解答题常见问题：不写“设”、跳步、符号错、漏检验、分类讨论漏情况、几何证明缺依据。\n## 4. 规范写法示范\n挑选最弱的一步或一段，给出“修改后版本”，并说明改了什么。\n## 5. 下一步\n给 2 条具体可执行的小任务（如补写检验、把一步跳步拆成两步、画图分类）。`,
    },
  ];
}

export function promptReportAdvice(stats, prefs) {
  const weakKinds = Object.entries(stats.recite.byKind || {}).map(([k, v]) => ({ k, v })).filter((x) => x.v.tracked > 0).sort((a, b) => (a.v.mastered / Math.max(1, a.v.total)) - (b.v.mastered / Math.max(1, b.v.total))).slice(0, 2)
    .map((x) => `${x.k}(${x.v.mastered}/${x.v.total})`).join('、');
  const weakItems = stats.weakItems.slice(0, 5).map((w) => `${w.title || w.front}`).join('、') || '暂无';
  const bc = stats.practice?.byCategory || {};
  const pct = (x) => (x && x.totalQ ? `${Math.round((x.acc ?? 0) * 100)}%` : '待测');
  return [
    { role: 'system', content: '你是懂中考数学命题、记忆心理学与青少年学习动机的初中数学老师。建议必须具体、可执行、不空洞，用 Markdown，总长 350–500 字。' },
    {
      role: 'user',
      content: `学生数据（来自本系统真实记录）：\n- 学段：${stats.stage?.label || prefs.stage || '初三'} · 当前册次：${stats.stage?.bookLabel || prefs.book || '九上'}（${stats.stage?.structureText || ''}）；系统按该学段结构加权估算（120 分制）。\n- 距中考 ${stats.daysLeft} 天；目标 ${prefs.target_score || stats.targetScore} 分；系统预估 ${stats.estimated || '暂无'}/120（${stats.scoreLabel}）。\n- 已掌握公式卡 ${stats.recite.mastered} 张，追踪 ${stats.recite.tracked} 张，平均保持率 ${Math.round(stats.recite.avgRetention * 100)}%，当前到期 ${stats.recite.dueNow} 张。\n- 公式定理清单：覆盖 ${stats.poems?.covered ?? '—'}/${stats.poems?.total ?? '—'} 条，已掌握 ${stats.poems?.mastered ?? 0} 条。\n- 连续学习 ${stats.streakDays} 天；每日精讲 ${stats.totals.readingAttempts} 篇；练习 ${stats.totals.practiceAttempts} 次；压轴规范解答学习 ${stats.totals.essayAttempts} 次。\n- 最薄弱公式卡类型：${weakKinds || '暂无'}；薄弱条目：${weakItems}。\n- 六维能力（权重随学段）：${stats.skills.map((s) => `${s.name}${s.value}（权重${s.weight ?? '—'}%）`).join(' / ')}。\n- 各模块专项正确率：数与式 ${pct(bc.shuyushi)} / 方程与不等式 ${pct(bc.fangcheng)} / 函数 ${pct(bc.hanshu)} / 图形与几何 ${pct(bc.tuxing)} / 统计与概率 ${pct(bc.tongji)} / 综合与实践 ${pct(bc.zonghe)}。\n\n请输出（建议要贴合该学段与当前册次的真实任务，不要给初一学生安排二次函数）：\n1. **一句话诊断**：当前最该补的短板是什么，为什么。\n2. **未来 7 天每天 20–40 分钟的安排**：按天给 3 个具体动作（复习多少张公式卡、精讲/练题/压轴怎么配），并说明如何根据到期量调整。\n3. **本周三个避坑提醒**：结合数据，不要泛泛而谈。\n4. **给学习者的一句鼓励**：具体、真诚，不喊口号。`,
    },
  ];
}
