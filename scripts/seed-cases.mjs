#!/usr/bin/env node
/**
 * 生成 12 条模拟案例与 12 张本地封面。
 * - 固定 seed 20261207，禁止 Math.random / Date.now / 环境变量参与生成。
 * - 默认写入 src/data/cases.generated.json 与 public/covers/case-XX.svg。
 * - --check 只读：逐字节比较入库产物与内存重新生成结果。
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const JSON_PATH = join(ROOT, 'src/data/cases.generated.json');
const COVERS_DIR = join(ROOT, 'public/covers');
const SEED = 20261207;
const CASE_COUNT = 12;
const CHECK = process.argv.includes('--check');

const TAG_POOL = [
  '前端',
  '后端',
  'DevOps',
  '可观测性',
  '性能',
  '架构',
  '数据库',
  '自动化',
  '安全',
  '云原生',
];
const ACCENTS = ['#22D3EE', '#2DD4BF', '#60A5FA'];

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const caseRng = (index) => mulberry32((SEED + (index + 1) * 0x9e3779b9) >>> 0);
const coverRng = (index) =>
  mulberry32(((SEED + (index + 1) * 0x9e3779b9) ^ 0xa5a5a5a5) >>> 0);

const pickInt = (rng, min, max) => min + Math.floor(rng() * (max - min + 1));

function shuffledIndices(length, rng) {
  const indices = Array.from({ length }, (_, i) => i);
  for (let i = length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices;
}

/** 复制 + Fisher-Yates + 取前 n，再按原池顺序回排。 */
function pickStable(pool, count, rng) {
  if (count <= 0) return [];
  const chosen = new Set(shuffledIndices(pool.length, rng).slice(0, count));
  return pool.filter((_, index) => chosen.has(index));
}

function summaryFor(scenario, variant) {
  if (variant === 0) {
    return `以${scenario.focus}为核心，为${scenario.audience}提供${scenario.solution}，${scenario.outcome}。`;
  }
  return `围绕${scenario.focus}，${scenario.pain}，通过${scenario.solution}${scenario.outcome}。`;
}

function backgroundFor(scenario, variant) {
  if (variant === 0) {
    return `${scenario.growth}之后，${scenario.pain}。团队需要在${scenario.constraint}的前提下补齐${scenario.capability}，并保证${scenario.quality}。项目以${scenario.approach}为主线，让${scenario.beneficiary}获得${scenario.benefit}。`;
  }
  return `随着${scenario.growth}，${scenario.pain}的问题逐渐暴露。原有方案难以兼顾${scenario.constraint}，${scenario.capability}成为当务之急。项目围绕${scenario.approach}展开，让${scenario.beneficiary}获得${scenario.benefit}。`;
}

const SCENARIOS = [
  {
    slug: 'atlas-observability',
    title: '星图全景可观测平台',
    role: '技术负责人',
    year: 2025,
    tags: ['可观测性', '前端', '架构'],
    label: 'OBSERVABILITY',
    stack: ['TypeScript', 'React', 'Go'],
    stackPool: ['Prometheus', 'Grafana', 'OpenTelemetry'],
    focus: '统一指标、日志与链路追踪',
    audience: '多业务线研发与值班团队',
    solution: '一站式可观测工作台',
    outcome: '把故障定位时间降低一半',
    pain: '指标与日志分散、排障依赖人工拼接',
    growth: '业务线从 3 条扩张到 6 条',
    constraint: '控制采集成本与查询延迟',
    capability: '统一查询与可视化能力',
    quality: '数据一致性与权限边界',
    approach: '统一数据模型加分层采集',
    beneficiary: '研发与值班团队',
    benefit: '更低的排障成本',
    responsibilities: [
      '主导平台整体架构与技术选型',
      '设计统一查询层与数据模型',
      '推动各业务线接入并制定采集规范',
      '建立可观测性指标与值班手册',
    ],
    highlights: [
      (r) => `故障定位时间缩短 ${pickInt(r, 30, 55)}%`,
      (r) => `查询吞吐提升 ${pickInt(r, 2, 4)} 倍`,
      (r) => `查询响应稳定在 ${pickInt(r, 120, 480)}ms 内`,
      (r) => `覆盖 ${pickInt(r, 4, 12)} 条核心业务线`,
      (r) => `告警噪声减少 ${pickInt(r, 40, 70)}%`,
    ],
  },
  {
    slug: 'harbor-delivery',
    title: '云港持续交付流水线',
    role: 'DevOps 工程师',
    year: 2024,
    tags: ['DevOps', '自动化', '云原生'],
    label: 'DELIVERY',
    stack: ['Kubernetes', 'GitHub Actions', 'Docker'],
    stackPool: ['Argo CD', 'Helm', 'Terraform'],
    focus: '多环境持续交付与发布自动化',
    audience: '四十余个微服务的研发团队',
    solution: '声明式流水线与灰度发布',
    outcome: '把发布从人工操作变成可回滚的标准流程',
    pain: '发布步骤靠脚本和口头约定、回滚依赖人工',
    growth: '微服务数量在一年内翻倍',
    constraint: '控制多环境配置漂移',
    capability: '可审计的发布流水线',
    quality: '权限隔离与回滚速度',
    approach: '流水线模板化与 GitOps 实践',
    beneficiary: '研发与运维团队',
    benefit: '可预测的发布节奏',
    responsibilities: [
      '设计多环境流水线模板与发布规范',
      '搭建 GitOps 同步与灰度发布机制',
      '治理多环境配置漂移与权限边界',
      '编写回滚手册并组织发布演练',
    ],
    highlights: [
      (r) => `发布耗时缩短 ${pickInt(r, 25, 50)}%`,
      (r) => `部署频率提升 ${pickInt(r, 2, 4)} 倍`,
      (r) => `回滚时间缩短至 ${pickInt(r, 5, 15)} 分钟`,
      (r) => `覆盖 ${pickInt(r, 4, 12)} 个业务团队`,
      (r) => `配置漂移问题减少 ${pickInt(r, 45, 75)}%`,
    ],
  },
  {
    slug: 'nova-design-system',
    title: '新星组件设计系统',
    role: '前端负责人',
    year: 2023,
    tags: ['前端', '架构', '性能'],
    label: 'DESIGN SYSTEM',
    stack: ['TypeScript', 'React', 'Storybook'],
    stackPool: ['Tailwind CSS', 'Vite', 'Vitest'],
    focus: '跨产品线的组件与设计令牌体系',
    audience: '五条产品线的前端团队',
    solution: '可复用的组件库与文档站',
    outcome: '把重复开发收敛为统一交付',
    pain: '组件重复实现、视觉规范分散',
    growth: '产品线从两条扩展到五条',
    constraint: '保持包体积与构建速度',
    capability: '一致的组件与主题能力',
    quality: '可访问性与向后兼容',
    approach: '设计令牌加分层组件架构',
    beneficiary: '产品与研发团队',
    benefit: '更快的界面交付速度',
    responsibilities: [
      '制定组件分层与设计令牌规范',
      '主导核心组件开发与文档站建设',
      '建立可访问性与视觉回归测试',
      '推动各产品线迁移与版本治理',
    ],
    highlights: [
      (r) => `重复组件开发减少 ${pickInt(r, 30, 55)}%`,
      (r) => `界面交付周期缩短 ${pickInt(r, 20, 45)}%`,
      (r) => `组件覆盖率提升至 ${pickInt(r, 70, 92)}%`,
      (r) => `核心包体积下降 ${pickInt(r, 15, 40)}%`,
      (r) => `可访问性缺陷减少 ${pickInt(r, 40, 70)}%`,
    ],
  },
  {
    slug: 'pulse-dashboard',
    title: '脉冲实时监控大屏',
    role: '全栈开发',
    year: 2024,
    tags: ['前端', '可观测性', '性能'],
    label: 'REALTIME',
    stack: ['TypeScript', 'Vue', 'WebSocket'],
    stackPool: ['ECharts', 'Go', 'Redis'],
    focus: '秒级刷新的实时监控大屏',
    audience: '运营指挥与值班团队',
    solution: '高刷新率的可视化大屏',
    outcome: '让异常在分钟级被发现',
    pain: '数据延迟高、图表刷新卡顿',
    growth: '监控指标从百级增长到万级',
    constraint: '控制浏览器渲染开销',
    capability: '稳定的实时数据通道',
    quality: '数据准确性与断线重连',
    approach: '增量推送加虚拟化渲染',
    beneficiary: '运营与值班人员',
    benefit: '更快的异常响应',
    responsibilities: [
      '设计实时数据通道与前端状态模型',
      '实现高刷新率图表与降级策略',
      '优化渲染性能与内存占用',
      '建立断线重连与数据校验机制',
    ],
    highlights: [
      (r) => `数据延迟降低至 ${pickInt(r, 1, 3)} 秒`,
      (r) => `首屏渲染时间缩短 ${pickInt(r, 25, 50)}%`,
      (r) => `稳定支撑 ${pickInt(r, 5000, 20000)} 个指标`,
      (r) => `断线恢复成功率达到 ${(pickInt(r, 950, 999) / 10).toFixed(1)}%`,
      (r) => `页面内存占用下降 ${pickInt(r, 20, 45)}%`,
    ],
  },
  {
    slug: 'ledger-core',
    title: '清账核心交易服务',
    role: '全栈开发',
    year: 2022,
    tags: ['后端', '数据库', '架构'],
    label: 'TRANSACTION',
    stack: ['Go', 'PostgreSQL', 'Redis'],
    stackPool: ['Kafka', 'gRPC', 'Docker'],
    focus: '高一致性的清结算交易链路',
    audience: '交易与财务系统',
    solution: '可审计的交易服务与账务模型',
    outcome: '把对账差异控制在可解释范围内',
    pain: '交易与账务状态不一致、对账成本高',
    growth: '日均交易量从十万级增长到百万级',
    constraint: '保证事务一致性与吞吐',
    capability: '幂等且可追溯的交易能力',
    quality: '故障恢复与数据可审计',
    approach: '事件驱动加幂等账务模型',
    beneficiary: '交易与财务团队',
    benefit: '更低的对账与修复成本',
    responsibilities: [
      '设计交易状态机与幂等策略',
      '实现账务模型与对账任务',
      '优化数据库索引与事务边界',
      '建立压测与故障演练流程',
    ],
    highlights: [
      (r) => `交易峰值提升至 ${pickInt(r, 2000, 8000)} TPS`,
      (r) => `对账差异率下降 ${pickInt(r, 50, 80)}%`,
      (r) => `接口平均耗时稳定在 ${pickInt(r, 80, 240)}ms`,
      (r) => `数据修复工单减少 ${pickInt(r, 40, 70)}%`,
      (r) => `核心链路可用性达到 ${(pickInt(r, 9950, 9999) / 100).toFixed(2)}%`,
    ],
  },
  {
    slug: 'beacon-alerting',
    title: '灯塔智能告警中心',
    role: '平台工程师',
    year: 2025,
    tags: ['可观测性', 'DevOps', '自动化'],
    label: 'ALERTING',
    stack: ['Go', 'Prometheus', 'Kubernetes'],
    stackPool: ['Alertmanager', 'Grafana', 'Python'],
    focus: '告警收敛与智能降噪',
    audience: '平台与业务值班团队',
    solution: '分级的告警聚合与路由',
    outcome: '把无效告警挡在值班之前',
    pain: '告警风暴频繁、缺少优先级',
    growth: '监控对象覆盖到全部核心服务',
    constraint: '保持告警时效与准确性',
    capability: '可配置的收敛与静默能力',
    quality: '误报率与召回率',
    approach: '规则分层加相似度聚合',
    beneficiary: '值班与业务团队',
    benefit: '更少的夜间打扰',
    responsibilities: [
      '设计告警分级与路由规则',
      '实现相似告警聚合与静默',
      '建设告警质量评估与回放',
      '梳理值班流程与升级路径',
    ],
    highlights: [
      (r) => `告警数量减少 ${pickInt(r, 40, 70)}%`,
      (r) => `误报率下降 ${pickInt(r, 30, 55)}%`,
      (r) => `关键告警触达时间缩短 ${pickInt(r, 20, 45)}%`,
      (r) => `覆盖 ${pickInt(r, 5, 15)} 个核心服务`,
      (r) => `夜间打扰次数下降 ${pickInt(r, 35, 65)}%`,
    ],
  },
  {
    slug: 'flow-orchestrator',
    title: '流川任务编排引擎',
    role: '平台工程师',
    year: 2023,
    tags: ['后端', '自动化', '云原生'],
    label: 'ORCHESTRATION',
    stack: ['Go', 'Kubernetes', 'Redis'],
    stackPool: ['gRPC', 'PostgreSQL', 'Docker'],
    focus: '跨服务任务编排与失败重试',
    audience: '数据与运营平台',
    solution: '可视化的编排引擎',
    outcome: '把长流程从脚本迁移到可观测引擎',
    pain: '任务依赖复杂、失败后难以续跑',
    growth: '批处理任务数量增长到千级',
    constraint: '控制调度延迟与资源占用',
    capability: '可恢复的任务编排能力',
    quality: '幂等执行与状态一致',
    approach: '有向无环图加事件驱动调度',
    beneficiary: '数据与运营团队',
    benefit: '更可靠的长流程执行',
    responsibilities: [
      '设计任务图模型与调度策略',
      '实现失败重试与断点续跑',
      '提供运行状态与链路追踪',
      '治理资源配额与任务优先级',
    ],
    highlights: [
      (r) => `任务失败重跑减少 ${pickInt(r, 45, 75)}%`,
      (r) => `调度延迟稳定在 ${pickInt(r, 50, 180)}ms`,
      (r) => `支撑日均 ${pickInt(r, 2000, 9000)} 个任务`,
      (r) => `人工介入次数下降 ${pickInt(r, 35, 65)}%`,
      (r) => `任务成功率提升至 ${(pickInt(r, 985, 999) / 10).toFixed(1)}%`,
    ],
  },
  {
    slug: 'cache-proxy',
    title: '极光边缘缓存代理',
    role: '全栈开发',
    year: 2021,
    tags: ['性能', '后端', '云原生'],
    label: 'EDGE CACHE',
    stack: ['Go', 'Nginx', 'Redis'],
    stackPool: ['Lua', 'Docker', 'Prometheus'],
    focus: '边缘节点的缓存命中与回源控制',
    audience: '面向全国访问的内容站点',
    solution: '多级缓存的边缘代理',
    outcome: '显著降低回源带宽与首字节时间',
    pain: '静态资源回源压力大、跨地域延迟高',
    growth: '日请求量从百万级增长到亿级',
    constraint: '控制缓存一致性与内存占用',
    capability: '可配置的缓存与预热能力',
    quality: '回源保护与故障隔离',
    approach: '分层缓存加主动预热',
    beneficiary: '内容与运营团队',
    benefit: '更稳定的访问体验',
    responsibilities: [
      '设计多级缓存与淘汰策略',
      '实现回源保护与灰度预热',
      '优化 TLS 与连接复用',
      '建设缓存命中率监控',
    ],
    highlights: [
      (r) => `缓存命中率提升至 ${pickInt(r, 85, 97)}%`,
      (r) => `回源带宽下降 ${pickInt(r, 30, 60)}%`,
      (r) => `首字节时间缩短 ${pickInt(r, 20, 45)}%`,
      (r) => `支撑峰值 ${pickInt(r, 20, 80)} 万 QPS`,
      (r) => `源站故障影响面缩小 ${pickInt(r, 40, 70)}%`,
    ],
  },
  {
    slug: 'tenant-portal',
    title: '多租户运营控制台',
    role: '全栈开发',
    year: 2022,
    tags: ['前端', '后端', '安全'],
    label: 'TENANT PORTAL',
    stack: ['TypeScript', 'React', 'Node.js'],
    stackPool: ['PostgreSQL', 'Redis', 'Tailwind CSS'],
    focus: '多租户权限与运营工作台',
    audience: '企业客户与内部运营',
    solution: '统一的多租户控制台',
    outcome: '让租户隔离与权限审计可验证',
    pain: '权限散落在多个系统、审计困难',
    growth: '租户数量从几十增长到数百',
    constraint: '保证租户隔离与查询性能',
    capability: '细粒度的权限与审计能力',
    quality: '数据隔离与操作可追溯',
    approach: '统一鉴权加租户上下文',
    beneficiary: '客户与运营团队',
    benefit: '更低的合规与支持成本',
    responsibilities: [
      '设计租户模型与权限矩阵',
      '实现统一鉴权与审计日志',
      '优化多租户查询与缓存',
      '完善操作流程与错误提示',
    ],
    highlights: [
      (r) => `权限配置时间缩短 ${pickInt(r, 40, 70)}%`,
      (r) => `审计覆盖率达到 ${pickInt(r, 90, 100)}%`,
      (r) => `租户查询性能提升 ${pickInt(r, 2, 4)} 倍`,
      (r) => `支持 ${pickInt(r, 100, 500)} 个租户并行使用`,
      (r) => `越权风险事件减少 ${pickInt(r, 50, 80)}%`,
    ],
  },
  {
    slug: 'data-warehouse',
    title: '星尘分析数仓',
    role: '技术负责人',
    year: 2024,
    tags: ['数据库', '架构', 'DevOps'],
    label: 'DATA WAREHOUSE',
    stack: ['ClickHouse', 'Python', 'Airflow'],
    stackPool: ['dbt', 'Kubernetes', 'Grafana'],
    focus: '面向分析场景的列式数仓',
    audience: '数据产品与业务分析团队',
    solution: '分层建模的数仓与指标层',
    outcome: '把报表产出从小时级缩短到分钟级',
    pain: '报表口径不一致、查询等待时间长',
    growth: '分析表数量增长到数百张',
    constraint: '控制存储成本与查询资源',
    capability: '统一口径的指标与建模能力',
    quality: '数据质量与任务稳定性',
    approach: '分层建模加质量校验',
    beneficiary: '分析与业务团队',
    benefit: '更可信也更及时的数据',
    responsibilities: [
      '设计数仓分层与指标口径',
      '搭建数据质量校验与告警',
      '优化查询与存储成本',
      '制定数据变更与发布流程',
    ],
    highlights: [
      (r) => `报表产出时间缩短 ${pickInt(r, 50, 80)}%`,
      (r) => `查询性能提升 ${pickInt(r, 3, 8)} 倍`,
      (r) => `数据质量告警减少 ${pickInt(r, 40, 70)}%`,
      (r) => `支撑 ${pickInt(r, 100, 400)} 张分析表`,
      (r) => `存储成本下降 ${pickInt(r, 20, 45)}%`,
    ],
  },
  {
    slug: 'secure-gateway',
    title: '长城零信任网关',
    role: 'DevOps 工程师',
    year: 2025,
    tags: ['安全', 'DevOps', '云原生'],
    label: 'ZERO TRUST',
    stack: ['Go', 'Kubernetes', 'Envoy'],
    stackPool: ['Terraform', 'Prometheus', 'Vault'],
    focus: '基于身份的服务访问控制',
    audience: '内部服务与远程办公人员',
    solution: '零信任访问网关',
    outcome: '把静态网络信任替换为持续校验',
    pain: '内网访问边界模糊、凭据分散',
    growth: '远程办公与多云环境成为常态',
    constraint: '保证访问延迟与可用性',
    capability: '细粒度的身份与策略控制',
    quality: '审计完整性与故障隔离',
    approach: '身份代理加策略即代码',
    beneficiary: '安全与平台团队',
    benefit: '更可控的访问边界',
    responsibilities: [
      '设计零信任访问与身份代理',
      '实现策略即代码与自动下发',
      '建设访问审计与异常检测',
      '组织演练与故障降级',
    ],
    highlights: [
      (r) => `内网暴露面减少 ${pickInt(r, 50, 80)}%`,
      (r) => `访问延迟增加控制在 ${pickInt(r, 5, 20)}ms`,
      (r) => `策略变更时间缩短 ${pickInt(r, 40, 70)}%`,
      (r) => `覆盖 ${pickInt(r, 20, 80)} 个内部服务`,
      (r) => `凭据泄露风险下降 ${pickInt(r, 45, 75)}%`,
    ],
  },
  {
    slug: 'release-radar',
    title: '发布雷达质量门禁',
    role: '平台工程师',
    year: 2026,
    tags: ['DevOps', '自动化', '前端'],
    label: 'QUALITY GATE',
    stack: ['TypeScript', 'GitHub Actions', 'Node.js'],
    stackPool: ['Playwright', 'Lighthouse', 'Docker'],
    focus: '发布前的自动化质量门禁',
    audience: '前端与全栈研发团队',
    solution: '统一的质量门禁面板',
    outcome: '把可回归的问题挡在发布之前',
    pain: '质量检查分散、结果难以追溯',
    growth: '前端仓库数量增加到二十余个',
    constraint: '控制流水线时长与稳定性',
    capability: '可配置的检查与阻断能力',
    quality: '结果可追溯与失败可解释',
    approach: '流水线聚合加基线对比',
    beneficiary: '研发与测试团队',
    benefit: '更稳定的发布质量',
    responsibilities: [
      '设计质量门禁规则与阈值',
      '集成性能、可访问性与冒烟检查',
      '实现结果聚合与基线对比',
      '治理流水线时长与误报',
    ],
    highlights: [
      (r) => `线上回归缺陷减少 ${pickInt(r, 35, 65)}%`,
      (r) => `质量检查覆盖 ${pickInt(r, 15, 30)} 个仓库`,
      (r) => `流水线平均时长控制在 ${pickInt(r, 6, 18)} 分钟`,
      (r) => `误报率下降 ${pickInt(r, 30, 60)}%`,
      (r) => `发布阻断响应缩短 ${pickInt(r, 20, 50)}%`,
    ],
  },
];

function buildCases() {
  if (SCENARIOS.length !== CASE_COUNT) {
    throw new Error(`场景数量应为 ${CASE_COUNT}，实际 ${SCENARIOS.length}`);
  }
  return SCENARIOS.map((scenario, index) => {
    const rng = caseRng(index);
    const id = `case-${String(index + 1).padStart(2, '0')}`;

    const tags = [...scenario.tags];
    if (rng() > 0.5) {
      const candidates = TAG_POOL.filter((tag) => !tags.includes(tag));
      const extra = pickStable(candidates, 1, rng)[0];
      if (extra) tags.push(extra);
    }

    const extraCount = Math.floor(rng() * 3);
    const extras = pickStable(scenario.stackPool, extraCount, rng);
    const stack = [...scenario.stack];
    for (const item of extras) {
      if (!stack.includes(item)) stack.push(item);
    }

    const summary = summaryFor(scenario, rng() < 0.5 ? 0 : 1);
    const background = backgroundFor(scenario, rng() < 0.5 ? 0 : 1);

    const responsibilityCount = 2 + Math.floor(rng() * 3);
    const responsibilities = pickStable(
      scenario.responsibilities,
      responsibilityCount,
      rng,
    );

    const highlightCount = 2 + Math.floor(rng() * 3);
    const chosenHighlights = new Set(
      shuffledIndices(scenario.highlights.length, rng).slice(0, highlightCount),
    );
    const highlights = scenario.highlights
      .filter((_, i) => chosenHighlights.has(i))
      .map((build) => build(rng));

    return {
      id,
      slug: scenario.slug,
      title: scenario.title,
      summary,
      tags,
      year: scenario.year,
      role: scenario.role,
      stack,
      cover: `/covers/${id}.svg`,
      highlights,
      link: 'https://example.com/',
      background,
      responsibilities,
    };
  });
}

function validateCase(item, index) {
  const errors = [];
  const expect = (condition, field, expected) => {
    if (!condition) errors.push(`${item?.id ?? `#${index + 1}`} ${field}: 期望 ${expected}`);
  };
  expect(item.id === `case-${String(index + 1).padStart(2, '0')}`, 'id', '连续编号');
  expect(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug), 'slug', 'kebab-case');
  expect(item.title.length >= 6 && item.title.length <= 30, 'title', '6–30 字符');
  expect(item.summary.length >= 40 && item.summary.length <= 100, 'summary', '40–100 字符');
  expect(Array.isArray(item.tags) && item.tags.length >= 2 && item.tags.length <= 4, 'tags', '2–4 个');
  expect(item.tags.every((tag) => TAG_POOL.includes(tag)), 'tags', '固定标签池');
  expect(new Set(item.tags).size === item.tags.length, 'tags', '不重复');
  expect(Number.isInteger(item.year) && item.year >= 2021 && item.year <= 2026, 'year', '2021–2026');
  expect(['前端负责人', '全栈开发', 'DevOps 工程师', '平台工程师', '技术负责人'].includes(item.role), 'role', '固定角色池');
  expect(Array.isArray(item.stack) && item.stack.length >= 3 && item.stack.length <= 6, 'stack', '3–6 项');
  expect(item.stack.every((s) => s.length >= 1 && s.length <= 24), 'stack', '每项 1–24 字符');
  expect(item.cover === `/covers/${item.id}.svg`, 'cover', '与 id 对应');
  expect(Array.isArray(item.highlights) && item.highlights.length >= 2 && item.highlights.length <= 4, 'highlights', '2–4 条');
  expect(item.highlights.every((h) => h.length >= 8 && h.length <= 40), 'highlights', '每条 8–40 字符');
  expect(item.link === 'https://example.com/', 'link', '模拟地址');
  expect(item.background.length >= 80 && item.background.length <= 200, 'background', '80–200 字符');
  expect(Array.isArray(item.responsibilities) && item.responsibilities.length >= 2 && item.responsibilities.length <= 4, 'responsibilities', '2–4 条');
  expect(item.responsibilities.every((r) => r.length >= 8 && r.length <= 60), 'responsibilities', '每条 8–60 字符');
  return errors;
}

function validateFile(file) {
  const errors = [];
  if (file.schemaVersion !== 1) errors.push('schemaVersion: 期望 1');
  if (file.seed !== SEED) errors.push(`seed: 期望 ${SEED}`);
  if (file.cases.length !== CASE_COUNT) errors.push(`cases: 期望 ${CASE_COUNT} 条`);
  const ids = new Set();
  const slugs = new Set();
  file.cases.forEach((item, index) => {
    errors.push(...validateCase(item, index));
    if (ids.has(item.id)) errors.push(`${item.id} id: 重复`);
    if (slugs.has(item.slug)) errors.push(`${item.id} slug: 重复`);
    ids.add(item.id);
    slugs.add(item.slug);
  });
  const countTag = (tag) => file.cases.filter((c) => c.tags.includes(tag)).length;
  if (countTag('前端') < 3) errors.push('tags: 前端方向不足 3 条');
  if (countTag('DevOps') < 3) errors.push('tags: DevOps 方向不足 3 条');
  return errors;
}

function escapeXml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function renderCover(index, item) {
  const rng = coverRng(index);
  const accent = ACCENTS[index % ACCENTS.length];
  const number = item.id.slice(-2);
  const shapes = [];
  const shapeCount = 3 + Math.floor(rng() * 3);

  for (let i = 0; i < shapeCount; i += 1) {
    const kind = i % 4;
    if (kind === 0) {
      const cx = 620 + Math.floor(rng() * 360);
      const cy = 110 + Math.floor(rng() * 230);
      const r = 50 + Math.floor(rng() * 120);
      const opacity = (0.25 + rng() * 0.45).toFixed(2);
      const width = 1 + Math.floor(rng() * 2);
      shapes.push(
        `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${accent}" stroke-opacity="${opacity}" stroke-width="${width}"/>`,
      );
    } else if (kind === 1) {
      let x = 600 + Math.floor(rng() * 180);
      let y = 90 + Math.floor(rng() * 220);
      const points = [`${x},${y}`];
      for (let p = 0; p < 3; p += 1) {
        x += 90 + Math.floor(rng() * 80);
        y = 80 + Math.floor(rng() * 300);
        points.push(`${x},${y}`);
      }
      const opacity = (0.25 + rng() * 0.4).toFixed(2);
      shapes.push(
        `<polyline points="${points.join(' ')}" fill="none" stroke="${accent}" stroke-opacity="${opacity}" stroke-width="2"/>`,
      );
    } else if (kind === 2) {
      const x = 600 + Math.floor(rng() * 230);
      const y = 90 + Math.floor(rng() * 220);
      const width = 90 + Math.floor(rng() * 180);
      const height = 70 + Math.floor(rng() * 140);
      const fillOpacity = (0.04 + rng() * 0.07).toFixed(2);
      const strokeOpacity = (0.18 + rng() * 0.17).toFixed(2);
      shapes.push(
        `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="12" fill="${accent}" fill-opacity="${fillOpacity}" stroke="${accent}" stroke-opacity="${strokeOpacity}"/>`,
      );
    } else {
      for (let d = 0; d < 3; d += 1) {
        const cx = 620 + Math.floor(rng() * 340);
        const cy = 100 + Math.floor(rng() * 240);
        const r = 4 + Math.floor(rng() * 6);
        shapes.push(
          `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${accent}" fill-opacity="0.55"/>`,
        );
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675" role="img" aria-hidden="true">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0A0F14"/>
      <stop offset="1" stop-color="#101821"/>
    </linearGradient>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M48 0H0V48" fill="none" stroke="#FFFFFF" stroke-opacity=".04"/>
    </pattern>
    <radialGradient id="glow" cx="76%" cy="10%" r="62%">
      <stop offset="0" stop-color="${accent}" stop-opacity=".18"/>
      <stop offset="1" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="675" fill="url(#bg)"/>
  <rect width="1200" height="675" fill="url(#grid)"/>
  <rect width="1200" height="675" fill="url(#glow)"/>
  ${shapes.join('\n  ')}
  <text x="72" y="84" fill="#5A7186" font-family="ui-monospace, monospace" font-size="16" letter-spacing="4">CASE STUDY</text>
  <text x="72" y="560" fill="${accent}" font-family="ui-monospace, monospace" font-size="96" font-weight="700">${number}</text>
  <text x="72" y="620" fill="#A9B8C7" font-family="ui-monospace, monospace" font-size="20" letter-spacing="4">${escapeXml(item.label)}</text>
  <text x="1128" y="620" text-anchor="end" fill="#5A7186" font-family="ui-monospace, monospace" font-size="16">SIMULATED CASE · loganz</text>
</svg>
`;
}

function serialize(file) {
  return `${JSON.stringify(file, null, 2)}\n`;
}

function buildAll() {
  const file = {
    schemaVersion: 1,
    seed: SEED,
    cases: buildCases(),
  };
  const errors = validateFile(file);
  if (errors.length > 0) {
    throw new Error(`生成结果自检失败:\n- ${errors.join('\n- ')}`);
  }
  const covers = new Map(
    SCENARIOS.map((scenario, index) => {
      const item = file.cases[index];
      return [item.cover, renderCover(index, { ...item, label: scenario.label })];
    }),
  );
  return { file, json: serialize(file), covers };
}

function runCheck({ json, covers }) {
  if (!existsSync(JSON_PATH)) {
    console.error(`seed:check 失败: 缺少 ${JSON_PATH}`);
    process.exitCode = 1;
    return;
  }
  const actual = readFileSync(JSON_PATH, 'utf8');
  if (actual !== json) {
    console.error(`seed:check 失败: ${JSON_PATH} 与重新生成结果不一致`);
    const actualLines = actual.split('\n');
    const expectedLines = json.split('\n');
    const limit = Math.max(actualLines.length, expectedLines.length);
    for (let i = 0; i < limit; i += 1) {
      if (actualLines[i] !== expectedLines[i]) {
        console.error(`  首个差异在第 ${i + 1} 行`);
        console.error(`  期望: ${expectedLines[i] ?? '<EOF>'}`);
        console.error(`  实际: ${actualLines[i] ?? '<EOF>'}`);
        break;
      }
    }
    process.exitCode = 1;
    return;
  }
  if (!existsSync(COVERS_DIR)) {
    console.error(`seed:check 失败: 缺少 ${COVERS_DIR}`);
    process.exitCode = 1;
    return;
  }
  const expectedNames = new Set([...covers.keys()].map((key) => key.split('/').pop()));
  const actualNames = new Set(
    readdirSync(COVERS_DIR).filter((name) => /^case-\d+[.]svg$/.test(name)),
  );
  for (const [coverPath, content] of covers) {
    const name = coverPath.split('/').pop();
    const file = join(COVERS_DIR, name);
    if (!existsSync(file)) {
      console.error(`seed:check 失败: 缺少封面 ${name}`);
      process.exitCode = 1;
      return;
    }
    if (readFileSync(file, 'utf8') !== content) {
      console.error(`seed:check 失败: 封面 ${name} 与重新生成结果不一致`);
      process.exitCode = 1;
      return;
    }
  }
  for (const name of actualNames) {
    if (!expectedNames.has(name)) {
      console.error(`seed:check 失败: 存在多余封面 ${name}`);
      process.exitCode = 1;
      return;
    }
  }
  console.log(`seed:check OK: ${covers.size} cases, ${covers.size} covers`);
}

function runWrite({ json, covers }) {
  mkdirSync(dirname(JSON_PATH), { recursive: true });
  mkdirSync(COVERS_DIR, { recursive: true });
  writeFileSync(JSON_PATH, json);
  for (const [coverPath, content] of covers) {
    writeFileSync(join(ROOT, 'public', coverPath.replace(/^[/]+/, '')), content);
  }
  const expectedNames = new Set([...covers.keys()].map((key) => key.split('/').pop()));
  for (const name of readdirSync(COVERS_DIR)) {
    if (/^case-\d+[.]svg$/.test(name) && !expectedNames.has(name)) {
      unlinkSync(join(COVERS_DIR, name));
    }
  }
  console.log(`seed OK: 写入 ${covers.size} 条案例与 ${covers.size} 张封面`);
}

try {
  const generated = buildAll();
  if (CHECK) runCheck(generated);
  else runWrite(generated);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
