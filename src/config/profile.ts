export interface Social {
  id: 'email' | 'github' | 'linkedin';
  label: string;
  href: string;
  icon: 'mail' | 'github' | 'linkedin';
}

export interface Experience {
  type: 'work' | 'education';
  org: string;
  role: string;
  start: string;
  end: string | null;
  summary?: string;
  points: string[];
}

export interface SkillGroup {
  id: 'frontend' | 'backend' | 'devops' | 'data-tools';
  title: string;
  items: string[];
}

export interface Profile {
  name: string;
  handle: string;
  title: string;
  tagline: string;
  location: string;
  email: string;
  resumeUrl: string;
  socials: Social[];
  experience: Experience[];
  skills: SkillGroup[];
  copyrightYear: number;
}

export const profile: Profile = {
  name: '林知远',
  handle: 'loganz',
  title: '全栈开发 & 运维工程师',
  tagline: '全栈开发与运维工程师，专注可观测性、自动化交付与性能优化。',
  location: '上海（占位）',
  email: 'hello@example.com',
  resumeUrl: '/resume.pdf',
  socials: [
    { id: 'email', label: '邮箱', href: 'mailto:hello@example.com', icon: 'mail' },
    { id: 'github', label: 'GitHub', href: 'https://github.com/0xthree3', icon: 'github' },
    { id: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/', icon: 'linkedin' },
  ],
  experience: [
    {
      type: 'work',
      org: '星阑科技',
      role: '高级全栈工程师',
      start: '2023-06',
      end: null,
      summary: '负责可观测平台与交付效率建设。',
      points: [
        '主导可观测平台前端与 API 网关重构，统一 6 条业务线的指标与日志入口。',
        '建立构建期数据校验与镜像发布流水线，发布耗时从 18 分钟降至 6 分钟。',
        '推动前端性能预算与可访问性基线，核心页面 LCP 稳定在 2 秒内。',
      ],
    },
    {
      type: 'work',
      org: '云舟数据',
      role: 'DevOps 工程师',
      start: '2021-03',
      end: '2023-05',
      summary: '维护多环境交付与云资源治理。',
      points: [
        '维护 40 余个微服务的 Kubernetes 集群与多环境发布，SLA 保持 99.95%。',
        '使用 Terraform 管理云资源，环境交付从 2 天缩短到 30 分钟。',
        '搭建 Prometheus 与 Grafana 告警体系，平均故障恢复时间下降 45%。',
      ],
    },
    {
      type: 'work',
      org: '澄明网络',
      role: '前端开发工程师',
      start: '2019-07',
      end: '2021-02',
      summary: '负责运营后台与数据看板。',
      points: [
        '负责运营后台与数据看板开发，支撑 12 个业务团队日常运营。',
        '引入组件库与自动化测试，重复开发量减少约 30%。',
      ],
    },
    {
      type: 'education',
      org: '东川大学',
      role: '计算机科学与技术（本科）',
      start: '2015-09',
      end: '2019-06',
      summary: '主修计算机系统与软件工程方向。',
      points: [
        '主修操作系统、数据库系统与计算机网络，完成分布式存储课程设计。',
        '参与校园开源社团，维护静态站点与 CI 构建流程。',
      ],
    },
  ],
  skills: [
    {
      id: 'frontend',
      title: '前端',
      items: ['TypeScript', 'React', 'Vue', 'Astro', 'Tailwind CSS', 'Vite', 'Web 性能优化', '可访问性'],
    },
    {
      id: 'backend',
      title: '后端',
      items: ['Node.js', 'Go', 'Python', 'REST', 'GraphQL', '微服务', '消息队列'],
    },
    {
      id: 'devops',
      title: '运维 / DevOps',
      items: [
        'Linux',
        'Kubernetes',
        'Docker',
        'Terraform',
        'GitHub Actions',
        'Prometheus',
        'Grafana',
        '可观测性',
      ],
    },
    {
      id: 'data-tools',
      title: '数据库与工具',
      items: ['PostgreSQL', 'Redis', 'MySQL', 'ClickHouse', 'Git', 'Nginx', '云平台'],
    },
  ],
  copyrightYear: 2026,
};
