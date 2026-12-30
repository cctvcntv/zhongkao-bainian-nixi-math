// 学段与册次元数据（前端）：注册/设置展示、六维能力、学习时长与心理提示
// 教材依据：人教版（2024 版）初中数学，按「七上—九下」册次与章节顺序铺开。
export type StageId = 'chu' | 'g1' | 'g2' | 'g3';
export type BookId = 'qc' | '7a' | '7b' | '8a' | '8b' | '9a' | '9b';

export interface StructureRow { name: string; score: string; note?: string }
export interface BookInfo { id: BookId; label: string; stage: StageId; order: number; grade: string; note: string }
export interface StageInfo {
  id: StageId;
  label: string;
  full: string;
  grade: string;
  minutes: number;
  registerSub: string;
  structure: StructureRow[];
  structureShort: string;
  features: string[];
  examTip: string;
  reciteNote: string;
  writingNote: string;
  cognitive: string;
  mind: string;
  focuses: string[];
  weights: Record<'shuyushi' | 'fangcheng' | 'hanshu' | 'tuxing' | 'tongji' | 'zonghe', number>;
}

export const BOOKS: BookInfo[] = [
  { id: 'qc', label: '小初衔接', stage: 'chu', order: 0, grade: '六年级 → 初一', note: '小学重点回炉 + 七上前置：分数小数、简易方程、平面图形、负数与数轴初步' },
  { id: '7a', label: '七上', stage: 'g1', order: 1, grade: '七年级上册', note: '第1章 有理数 / 第2章 有理数的运算 / 第3章 代数式 / 第4章 整式的加减 / 第5章 一元一次方程 / 第6章 几何图形初步' },
  { id: '7b', label: '七下', stage: 'g1', order: 2, grade: '七年级下册', note: '第7章 相交线与平行线 / 第8章 实数 / 第9章 平面直角坐标系 / 第10章 二元一次方程组 / 第11章 不等式与不等式组 / 第12章 数据的收集、整理与描述' },
  { id: '8a', label: '八上', stage: 'g2', order: 3, grade: '八年级上册', note: '第13章 三角形 / 第14章 全等三角形 / 第15章 轴对称 / 第16章 整式的乘法 / 第17章 因式分解 / 第18章 分式' },
  { id: '8b', label: '八下', stage: 'g2', order: 4, grade: '八年级下册', note: '第19章 二次根式 / 第20章 勾股定理 / 第21章 四边形 / 第22章 函数 / 第23章 一次函数 / 第24章 数据的分析' },
  { id: '9a', label: '九上', stage: 'g3', order: 5, grade: '九年级上册', note: '第25章 一元二次方程 / 第26章 二次函数 / 第27章 反比例函数 / 第28章 旋转 / 第29章 圆 / 第30章 直线与圆的位置关系' },
  { id: '9b', label: '九下', stage: 'g3', order: 6, grade: '九年级下册', note: '第31章 相似 / 第32章 锐角三角函数 / 第33章 投影与视图 / 第34章 随机事件的概率' },
];

export function booksForStage(stage?: string): BookInfo[] {
  return BOOKS.filter((b) => b.stage === stage);
}

export const STAGE_LIST: StageInfo[] = [
  {
    id: 'chu', label: '小初衔接', full: '小初衔接（六年级暑假 — 初一入学）', grade: '六年级 → 初一', minutes: 20,
    registerSub: '计算 30 · 式与方程 20 · 图形 25 · 统计与应用 15 · 思维 10',
    structure: [
      { name: '计算与数感', score: '30%', note: '分数小数四则、运算律简算' },
      { name: '式与方程', score: '20%', note: '用字母表示数、等式性质、简易方程' },
      { name: '图形与几何', score: '25%', note: '三角形、平行四边形、梯形、圆的面积与单位' },
      { name: '统计与应用', score: '15%', note: '简单统计图与行程、工程等数量关系' },
      { name: '思维拓展', score: '10%', note: '审题习惯、草稿分区、分类讨论启蒙' },
    ],
    structureShort: '计算 30 + 式与方程 20 + 图形 25 + 统计应用 15 + 思维 10',
    features: ['不套中考卷型，按衔接能力结构安排', '每天 20 分钟，分两段完成', '重点在计算准确率与学习习惯，不在难题'],
    examTip: '这个阶段不比分数，比开学后能不能跟上节奏',
    reciteNote: '小学分数小数、简易方程、平面图形面积 + 七上有理数、代数式、方程、几何初步的衔接内容',
    writingNote: '先把“设、列、解、验、答”写完整，过程比答案更重要',
    cognitive: '仍以具体形象思维为主，一次专注 10–15 分钟已是上限，需要任务切块。',
    mind: '刚换环境，最怕“我是不是跟不上”。多用小步成功和可视化进步，别用排名刺激。',
    focuses: ['计算：分数小数四则与简算，先提准确率', '方程：等式性质与简易方程，会列会解', '图形：三角形、平行四边形、梯形、圆的面积', '衔接：负数、数轴、绝对值、代数式初步'],
    weights: { shuyushi: 0.32, fangcheng: 0.18, hanshu: 0.06, tuxing: 0.24, tongji: 0.08, zonghe: 0.12 },
  },
  {
    id: 'g1', label: '初一', full: '初一（七年级）', grade: '七年级', minutes: 25,
    registerSub: '选择 30 · 填空 18 · 解答 72（120 分参考；按七上、七下教材顺序）',
    structure: [
      { name: '有理数与整式', score: '约 30 分', note: '有理数运算、代数式、整式加减、实数、二次根式' },
      { name: '方程与不等式', score: '约 25 分', note: '一元一次方程、二元一次方程组、不等式组' },
      { name: '图形与几何', score: '约 30 分', note: '几何图形初步、相交线与平行线' },
      { name: '坐标系与数据', score: '约 20 分', note: '平面直角坐标系、数据的收集整理与描述' },
      { name: '综合与实践', score: '约 15 分', note: '行程、工程、方案选择与解答规范' },
    ],
    structureShort: '选择30 + 填空18 + 解答72（120 分参考）',
    features: ['有理数与整式是计算地基', '一元一次方程开始列方程解应用题', '七下进入平行线、实数、方程组与不等式'],
    examTip: '初一拉分在“计算准确率 + 方程会列 + 几何会写”，别急着刷难题',
    reciteNote: '七上：有理数、代数式、整式加减、一元一次方程、几何图形初步；七下：相交线与平行线、实数、坐标系、方程组、不等式、数据',
    writingNote: '解答题写“设、列、解、验、答”，一步一行不跳步',
    cognitive: '开始出现抽象概括，但仍需具体例子支撑；注意力 20 分钟左右，需要任务切块。',
    mind: '自我意识觉醒，很在意同伴与老师评价。用“和自己比”的进步曲线，代替横向比较。',
    focuses: ['有理数运算：先定符号再算绝对值', '整式加减：同类项、去括号负号全变', '一元一次方程：五步法 + 行程工程应用', '几何初步：线段中点、角平分线、平行线倒角'],
    weights: { shuyushi: 0.28, fangcheng: 0.20, hanshu: 0.08, tuxing: 0.24, tongji: 0.10, zonghe: 0.10 },
  },
  {
    id: 'g2', label: '初二', full: '初二（八年级）', grade: '八年级', minutes: 30,
    registerSub: '选择 30 · 填空 18 · 解答 72（120 分参考；按八上、八下教材顺序）',
    structure: [
      { name: '数与式', score: '约 20 分', note: '整式乘法、乘法公式、因式分解、分式、二次根式' },
      { name: '方程与不等式', score: '约 15 分', note: '分式方程、方程与函数综合' },
      { name: '函数', score: '约 20 分', note: '函数概念、一次函数图象与性质' },
      { name: '图形与几何', score: '约 35 分', note: '三角形、全等、轴对称、勾股定理、四边形' },
      { name: '数据与综合', score: '约 10 分', note: '数据分析、一次函数应用与解答规范' },
    ],
    structureShort: '选择30 + 填空18 + 解答72（120 分参考）',
    features: ['全等证明是几何分水岭', '因式分解与分式要求变形基本功', '一次函数开始数形结合'],
    examTip: '初二分水岭：全等证明与一次函数是提分最快的两块',
    reciteNote: '八上：三角形、全等三角形、轴对称、整式乘法、因式分解、分式；八下：二次根式、勾股定理、四边形、函数、一次函数、数据分析',
    writingNote: '几何证明写清“在△…和△…中”与判定依据；函数题画草图',
    cognitive: '形式运算思维发展，能理解证明与函数图象；但容易“看懂了、做不对”，需要动笔写过程。',
    mind: '两极分化开始显现，容易出现“怎么努力也没用”的习得性无助。要训练归因：把失败归到方法，不归到能力。',
    focuses: ['全等三角形：找条件、写证明、等腰分类', '整式乘法与因式分解、分式方程检验', '勾股定理与四边形：判定先证平行四边形', '一次函数：k 定增减、b 定截距，数形结合'],
    weights: { shuyushi: 0.18, fangcheng: 0.16, hanshu: 0.22, tuxing: 0.26, tongji: 0.08, zonghe: 0.10 },
  },
  {
    id: 'g3', label: '初三', full: '初三（九年级 · 中考冲刺）', grade: '九年级', minutes: 40,
    registerSub: '选择 30 · 填空 18 · 解答 72（120 分参考，部分 150 分制）',
    structure: [
      { name: '选择与填空', score: '约 48 分', note: '基础计算、函数图象、几何判断、概率统计' },
      { name: '方程与函数', score: '约 30 分', note: '一元二次方程、二次函数、反比例函数' },
      { name: '图形与几何', score: '约 30 分', note: '旋转、圆、直线与圆、相似、锐角三角函数' },
      { name: '统计与概率', score: '约 12 分', note: '随机事件、列表或树状图求概率' },
      { name: '压轴与规范', score: '约 0–20 分', note: '二次函数与几何综合、分类讨论、步骤规范' },
    ],
    structureShort: '选择30 + 填空18 + 解答72（120 分参考，部分地区 150 分制）',
    features: ['全卷限时，考时间分配', '二次函数与圆是压轴主角', '压轴题按小问给分，第一问务必拿满'],
    examTip: '初三不是学新东西，是把会的变成“稳定拿分”',
    reciteNote: '九上：一元二次方程、二次函数、反比例函数、旋转、圆、直线与圆；九下：相似、锐角三角函数、投影与视图、随机事件的概率',
    writingNote: '压轴题分问写：先求解析式，再列式，再分类讨论，每问都写清范围',
    cognitive: '能进行抽象思辨，但考试压力下易“会做却做不对”；需限时训练与错题回炉。',
    mind: '中考焦虑集中期。要区分“可控”与“不可控”，把注意力放回今天能完成的三件事上。',
    focuses: ['二次函数：三种解析式、配方求最值、查自变量范围', '圆：垂径配勾股、直径对直角、切线连半径', '相似与锐角三角函数：对应边、特殊角、解直角三角形', '全卷限时：错题回炉、压轴分问拿分'],
    weights: { shuyushi: 0.12, fangcheng: 0.14, hanshu: 0.26, tuxing: 0.28, tongji: 0.08, zonghe: 0.12 },
  },
];

export const STAGE_IDS: StageId[] = STAGE_LIST.map((s) => s.id);

export function stageInfo(id?: string): StageInfo {
  return STAGE_LIST.find((s) => s.id === id) || STAGE_LIST[3];
}

/** 学段标签（初中版不再区分省份，统一显示学段） */
export function stageLabel(id?: string): string {
  return stageInfo(id).label;
}
