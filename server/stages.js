// 学段与册次元数据（服务端）：小初衔接 / 初一 / 初二 / 初三
// 教材依据：人教版（2024 版）初中数学，按「七上—九下」册次与章节顺序铺开。
// 学段决定：六维能力权重、默认学习时长与心理提示；册次决定：当前能看到的公式卡、题目、精讲与攻略，
// 后续册次内容一律不解锁，避免超前于校内进度。
export const STAGES = ['chu', 'g1', 'g2', 'g3'];

export const BOOKS = [
  { id: 'qc', label: '小初衔接', stage: 'chu', order: 0, grade: '六年级 → 初一', note: '小学重点回炉 + 七上前置：分数小数、简易方程、平面图形、负数与数轴初步' },
  { id: '7a', label: '七上', stage: 'g1', order: 1, grade: '七年级上册', note: '第1章 有理数 / 第2章 有理数的运算 / 第3章 代数式 / 第4章 整式的加减 / 第5章 一元一次方程 / 第6章 几何图形初步' },
  { id: '7b', label: '七下', stage: 'g1', order: 2, grade: '七年级下册', note: '第7章 相交线与平行线 / 第8章 实数 / 第9章 平面直角坐标系 / 第10章 二元一次方程组 / 第11章 不等式与不等式组 / 第12章 数据的收集、整理与描述' },
  { id: '8a', label: '八上', stage: 'g2', order: 3, grade: '八年级上册', note: '第13章 三角形 / 第14章 全等三角形 / 第15章 轴对称 / 第16章 整式的乘法 / 第17章 因式分解 / 第18章 分式' },
  { id: '8b', label: '八下', stage: 'g2', order: 4, grade: '八年级下册', note: '第19章 二次根式 / 第20章 勾股定理 / 第21章 四边形 / 第22章 函数 / 第23章 一次函数 / 第24章 数据的分析' },
  { id: '9a', label: '九上', stage: 'g3', order: 5, grade: '九年级上册', note: '第25章 一元二次方程 / 第26章 二次函数 / 第27章 反比例函数 / 第28章 旋转 / 第29章 圆 / 第30章 直线与圆的位置关系' },
  { id: '9b', label: '九下', stage: 'g3', order: 6, grade: '九年级下册', note: '第31章 相似 / 第32章 锐角三角函数 / 第33章 投影与视图 / 第34章 随机事件的概率' },
];

export const BOOK_MAP = new Map(BOOKS.map((b) => [b.id, b]));
export const DEFAULT_BOOK_BY_STAGE = { chu: 'qc', g1: '7a', g2: '8a', g3: '9a' };
export const STAGE_BOOKS = { chu: ['qc'], g1: ['7a', '7b'], g2: ['8a', '8b'], g3: ['9a', '9b'] };

export const STAGE_META = {
  chu: {
    label: '小初衔接', full: '小初衔接（六年级暑假 — 初一入学）', order: 1, grade: '六年级 → 初一',
    structureText: '计算与数感 30 + 式与方程 20 + 图形与几何 25 + 统计与应用 15 + 思维拓展 10（按小初衔接能力结构，不套中考卷型）',
    reciteNote: '以小学分数小数、简易方程、平面图形面积 + 七上有理数、代数式、方程、几何图形初步的衔接内容为主',
    examTip: '这个阶段不比分数，比的是开学后能不能跟上节奏',
    minutes: 20,
    cognitive: '仍以具体形象思维为主，长时间抽象讲解容易走神；一次专注 10–15 分钟已是上限，需要任务切块。',
    mind: '刚换环境，最怕「我是不是跟不上」。多用小步成功和可视化进步，别用排名刺激。',
    focuses: ['计算：分数小数四则与简算，先把准确率提上来', '方程：等式性质与简易方程，会列会解', '图形：三角形、平行四边形、梯形、圆的面积与单位换算', '衔接：负数、数轴、绝对值、代数式初步'],
    weights: { shuyushi: 0.32, fangcheng: 0.18, hanshu: 0.06, tuxing: 0.24, tongji: 0.08, zonghe: 0.12 },
    dailyMix: [['pb-shuyushi', 2], ['pb-fangcheng', 1], ['pb-tuxing', 2], ['pb-zonghe', 1]],
  },
  g1: {
    label: '初一', full: '初一（七年级）', order: 2, grade: '七年级',
    structureText: '选择 30 + 填空 18 + 解答 72（120 分参考；初一按七上、七下教材章节顺序组卷）',
    reciteNote: '七上：有理数、代数式、整式加减、一元一次方程、几何图形初步；七下：相交线与平行线、实数、坐标系、二元一次方程组、不等式、数据',
    examTip: '初一拉分在「计算准确率 + 方程会列 + 几何会写」，别急着刷难题',
    minutes: 25,
    cognitive: '开始出现抽象概括，但仍需具体例子支撑；注意力 20 分钟左右，需要任务切块。',
    mind: '自我意识觉醒，很在意同伴与老师评价。用「和自己比」的进步曲线，代替横向比较。',
    focuses: ['有理数与整式：先定符号再算，同类项才合并', '一元一次方程：五步法解方程，找等量关系列应用题', '几何初步：线段中点、角平分线、平行线倒角', '七下同步：实数、坐标系、方程组、不等式组、统计图'],
    weights: { shuyushi: 0.28, fangcheng: 0.20, hanshu: 0.08, tuxing: 0.24, tongji: 0.10, zonghe: 0.10 },
    dailyMix: [['pb-shuyushi', 2], ['pb-fangcheng', 1], ['pb-tuxing', 2], ['pb-zonghe', 1]],
  },
  g2: {
    label: '初二', full: '初二（八年级）', order: 3, grade: '八年级',
    structureText: '选择 30 + 填空 18 + 解答 72（120 分参考；初二按八上、八下教材章节顺序组卷）',
    reciteNote: '八上：三角形、全等三角形、轴对称、整式乘法、因式分解、分式；八下：二次根式、勾股定理、四边形、函数、一次函数、数据分析',
    examTip: '初二分水岭：全等证明与函数入门是提分最快的两块',
    minutes: 30,
    cognitive: '形式运算思维发展，能理解证明与函数图象；但容易「看懂了、做不对」，需要动笔写过程。',
    mind: '两极分化开始显现，容易出现「怎么努力也没用」的习得性无助。要给出归因训练：把失败归到方法，不归到能力。',
    focuses: ['全等与轴对称：找条件、写证明、分类讨论', '整式乘法与因式分解、分式方程必须检验', '勾股定理与四边形：判定先证平行四边形', '一次函数：k 定增减、b 定截距，数形结合'],
    weights: { shuyushi: 0.18, fangcheng: 0.16, hanshu: 0.22, tuxing: 0.26, tongji: 0.08, zonghe: 0.10 },
    dailyMix: [['pb-shuyushi', 1], ['pb-fangcheng', 1], ['pb-hanshu', 1], ['pb-tuxing', 2], ['pb-zonghe', 1]],
  },
  g3: {
    label: '初三', full: '初三（九年级 · 中考冲刺）', order: 4, grade: '九年级',
    structureText: '选择 30 + 填空 18 + 解答 72（120 分参考，部分地区 150 分制；初三按九上、九下教材章节顺序组卷）',
    reciteNote: '九上：一元二次方程、二次函数、反比例函数、旋转、圆、直线与圆；九下：相似、锐角三角函数、投影与视图、随机事件的概率',
    examTip: '初三不是学新东西，是把会的变成「稳定拿分」',
    minutes: 40,
    cognitive: '能进行抽象思辨，但考试压力下易「会做却做不对」；需限时训练与错题回炉。',
    mind: '中考焦虑集中期。要区分「可控」与「不可控」，把注意力放回今天能完成的三件事上。',
    focuses: ['二次函数：三种解析式、配方求最值、检查自变量范围', '圆：垂径配勾股、直径对直角、切线连半径', '相似与锐角三角函数：对应边成比例、特殊角、解直角三角形', '中考全卷节奏：限时套练、错题回炉、压轴题分问拿分'],
    weights: { shuyushi: 0.12, fangcheng: 0.14, hanshu: 0.26, tuxing: 0.28, tongji: 0.08, zonghe: 0.12 },
    dailyMix: [['pb-shuyushi', 1], ['pb-fangcheng', 1], ['pb-hanshu', 2], ['pb-tuxing', 1], ['pb-tongji', 1], ['pb-zonghe', 1]],
  },
};

/** 学段专属题组（其他学段账号不可见，避免「超前刷题」造成挫败） */
export const EXCLUSIVE_SETS = {
  chu: ['pb-qc'],
  g1: ['pb-g1'],
  g2: ['pb-g2'],
  g3: ['pb-g3'],
};

export function normalizeStage(s) { return STAGES.includes(s) ? s : 'g3'; }
export function stageMeta(s) { return STAGE_META[normalizeStage(s)]; }
export function stageLabel(s) { return stageMeta(s).label; }
export function stageWeights(s) { return stageMeta(s).weights; }
export function stageRank(s) { return stageMeta(s).order; }

/* ---------------- 册次与进度闸门 ---------------- */
export function bookInfo(id) { return BOOK_MAP.get(id) || BOOKS[1]; }
export function bookLabel(id) { return bookInfo(id).label; }
export function bookOrder(id) { return bookInfo(id).order; }
export function booksForStage(stage) {
  const st = normalizeStage(stage);
  return BOOKS.filter((b) => b.stage === st);
}
export function defaultBookForStage(stage) { return DEFAULT_BOOK_BY_STAGE[normalizeStage(stage)]; }
/** 把用户传入的册次规整为「属于该学段」的合法册次；不合法则回落到该学段默认册次 */
export function normalizeBook(stage, book) {
  const st = normalizeStage(stage);
  const list = STAGE_BOOKS[st] || [];
  return list.includes(String(book || '')) ? String(book) : defaultBookForStage(st);
}
/** 当前册次及以前（更低年级 / 更早学期）的所有册次，用于「不超前」过滤 */
export function allowedBooks(stage, book) {
  const cur = normalizeBook(stage, book);
  const lim = bookOrder(cur);
  return BOOKS.filter((b) => b.order <= lim);
}
export function allowedBookIds(stage, book) { return allowedBooks(stage, book).map((b) => b.id); }
export function bookAllowed(itemBook, stage, book) {
  if (!itemBook) return true;
  return bookOrder(itemBook) <= bookOrder(normalizeBook(stage, book));
}

/** 某学段可用的全部题组：通用题组 + 本学段专属题组 */
export function allowedSetIds(stage, allSetIds = []) {
  const st = normalizeStage(stage);
  const exclusive = new Set(Object.values(EXCLUSIVE_SETS).flat());
  return allSetIds.filter((id) => !exclusive.has(id) || EXCLUSIVE_SETS[st].includes(id));
}
export function setAllowedForStage(setId, stage) {
  const st = normalizeStage(stage);
  const exclusive = Object.values(EXCLUSIVE_SETS).flat();
  if (!exclusive.includes(setId)) return true;
  return EXCLUSIVE_SETS[st].includes(setId);
}
export function setOwnerStage(setId) {
  for (const [st, list] of Object.entries(EXCLUSIVE_SETS)) if (list.includes(setId)) return st;
  return '';
}
