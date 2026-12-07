# loganz · 在线简历与案例展示

面向国内求职场景的个人网站：单页在线简历（首屏 / 经历 / 案例 / 技能 / 联系）+ 12 个案例详情 + 404。
纯静态站点，部署在 GitHub Pages 项目子路径 `https://0xthree3.github.io/loganz/`。

> ## ⚠️ 占位内容，发布前必须替换
>
> 1. **姓名 / 城市 / 简介**：`src/config/profile.ts`（当前为虚构的「林知远」）。
> 2. **邮箱 / GitHub / LinkedIn**：同上 `socials`（当前 `hello@example.com`、GitHub 所有者地址、LinkedIn 根地址）。
> 3. **简历 PDF**：`public/resume.pdf`（当前为 ASCII 占位 PDF，含醒目 PLACEHOLDER 声明）。
> 4. **案例内容**：`src/data/cases.generated.json` 与 `public/covers/`（当前为固定 seed 生成的模拟数据）。
> 5. **自定义域名**（如启用）：修改 `astro.config.mjs` 的 `site`/`base` 与仓库 Pages 设置。
>
> 替换后仍需满足三档响应式（375 / 768 / 1440）、对比度与 SEO 要求。案例、公司、学校、项目均为虚构，页面已标注「模拟数据」。

## 技术栈

| 项 | 版本 / 选择 |
| --- | --- |
| Astro | `5.18.2`（`output: 'static'`，`trailingSlash: 'always'`） |
| Tailwind CSS | `3.4.19` + `@astrojs/tailwind@6.0.2` |
| 数据校验 | Zod `3.25.76`（构建期校验，失败即中断构建） |
| 类型检查 | `@astrojs/check@0.9.12` + TypeScript `5.9.3` |
| 运行时 | 0 前端框架、0 第三方请求、0 网络字体；仅约 1KB 原生移动菜单脚本 |
| 运行环境 | Node 20 LTS（实测 20.20.2）、npm 10（实测 10.8.2） |

## 本地开发

```bash
npm ci
npm run dev
# 打开 http://localhost:4321/loganz/
```

生产构建与预览：

```bash
npm run build      # 先 astro check，再生成 dist/
npm run preview    # http://localhost:4321/loganz/
```

## 命令表

| 命令 | 行为 |
| --- | --- |
| `npm ci` | 按 `package-lock.json` 安装依赖 |
| `npm run dev` | 本地开发（`/loganz/` 子路径） |
| `npm run check` | `astro check` 类型/模板检查 |
| `npm run build` | `check` + 静态构建，产出首页、12 个详情、404 |
| `npm run preview` | 预览 `dist/` |
| `npm run seed` | 用固定 seed 生成 12 条案例 JSON + 12 张 SVG 封面 |
| `npm run seed:check` | 只读校验入库产物与重新生成结果逐字节一致 |
| `npm run gen:assets` | 生成 OG PNG、favicon PNG 与 favicon SVG |
| `npm run gen:resume` | 生成占位简历 PDF |
| `npm run check:content` | 扫描手机号/身份证/银行卡/非白名单外链/凭据/真实机构 |
| `npm run check:links` | 构建后检查内部路由、静态资源、锚点、外链白名单 |
| `npm run check:seo` | 构建后检查 title/description 唯一、canonical/OG/favicon/单 h1/lang |
| `npm run verify` | `seed:check` + `check:content` + `build` + `check:links` + `check:seo` |

## 案例数据与重新生成

- 生成脚本：`scripts/seed-cases.mjs`；Schema：`src/schemas/case.ts`；输出：`src/data/cases.generated.json` 与 `public/covers/case-01.svg … case-12.svg`。
- 固定 seed：`20261207`（写在脚本与数据文件中）；PRNG 为自实现 mulberry32，生成过程不读取当前时间、`Math.random()`、环境变量或文件系统顺序。
- 12 个案例由固定场景骨架 + PRNG 填充叙事/指标/标签/技术栈/封面几何；每条字段与长度约束由脚本自检和 Zod 双重校验。

重新生成流程：

```bash
npm run seed          # 写入 JSON + 封面（不要手改生成文件）
npm run seed:check    # 逐字节核对，应输出 seed:check OK: 12 cases, 12 covers
git diff --exit-code -- src/data/cases.generated.json public/covers
```

需要新增/调整场景时修改 `scripts/seed-cases.mjs` 的 `SCENARIOS`，再执行上述流程；数量常量与 Schema 的 `.length(12)` 必须同步修改（属于需求变更）。

## 内容替换位置

| 内容 | 位置 |
| --- | --- |
| 姓名/职位/简介/城市/邮箱/社交链接 | `src/config/profile.ts` |
| 工作与教育经历（已按结束时间倒序展示） | `profile.experience` |
| 技能分组 | `profile.skills` |
| UI 固定文案（导航/CTA/页脚/404/可访问名称） | `src/i18n/zh-CN.ts` |
| 简历 PDF | `public/resume.pdf`（替换文件即可；建议 ≤2MB） |
| 案例数据/封面 | 见上一节脚本流程 |
| 站点 URL / 子路径 | 仅 `astro.config.mjs` 的 `site` / `base`；内部 URL 统一经 `src/lib/url.ts` |

## 部署到 GitHub Pages

> **工作流启用说明**：本次自动化推送凭据仅含 `repo` scope，没有 `workflow` scope，GitHub 会拒绝该凭据创建/更新 `.github/workflows/*`。因此工作流正文以 [`docs/pages-workflow.yml`](docs/pages-workflow.yml) 交付。合并后，由具备 `workflow` scope 的维护者执行：
>
> ```bash
> mkdir -p .github/workflows
> cp docs/pages-workflow.yml .github/workflows/deploy.yml
> git add .github/workflows/deploy.yml
> git commit -m "ci: enable GitHub Pages workflow"
> git push
> ```
>
> 首个提交后，后续 CI 即可自动执行；启用后的 `.github/workflows/deploy.yml` 与 `docs/pages-workflow.yml` 内容一致，不要同时维护两份。

1. 仓库 **Settings → Pages → Source** 选择 **GitHub Actions**。
2. 工作流启用后，推送 `main` 会依次执行：`npm ci` → `seed:check` → `check:content` → `build` → `check:links` → `check:seo` → 上传并部署 `dist/`。
3. PR 只构建校验，不部署（`deploy` job 带 `if` 条件）。
4. 站点预期地址：`https://0xthree3.github.io/loganz/`；404 为 `dist/404.html`。

如启用自定义域名，修改 `astro.config.mjs` 的 `site`/`base` 并同步 Pages 设置；不要在其他文件硬编码根路径。

## 质量与验收证据

- 构建/类型：`npm run check`、`npm run build` 通过（14 个页面）。
- 数据：`npm run seed:check` 通过；连续两次 `npm run seed` 后 `git diff` 为空。
- 内容：`npm run check:content` 通过（无敏感信息、无非白名单外链）。
- 链接：`npm run check:links` 通过（14 页、内部链接与锚点全部可达）。
- SEO：`npm run check:seo` 通过（title/description 唯一、canonical/OG/favicon、单 h1、`lang=zh-CN`）。
- 浏览器检查：`docs/checks/responsive.txt`（375 / 768 / 1440 无横向滚动、移动菜单键盘操作、Esc 焦点返还、锚点不被吸顶头部遮挡、200% 文本缩放、无 JS 兜底、无 console 报错、无第三方请求）。
- Lighthouse（移动端默认节流，Chrome for Testing 159.0.8154.6，本地 `npm run preview`）：
  - 首页：Performance **100** / Accessibility **100** / SEO **100**
  - 详情页 `cases/atlas-observability/`：Performance **100** / Accessibility **100** / SEO **100**
  - 报告：`docs/lighthouse/home-mobile.report.{json,html}`、`docs/lighthouse/case-atlas-mobile.report.{json,html}`
- 截图：`docs/screenshots/`（`home-375-full`、`home-768-full`、`home-1440-viewport`、`home-1440-full`、`timeline-1440`、`cases-1440`、`skills-1440`、`contact-1440`、`case-atlas-1440`、`mobile-menu-open-375`）。
- 命令日志：`docs/checks/`。

复现 Lighthouse（需本机 Chrome/Chromium）：

```bash
npm run build
npm run preview   # 另开终端
npx lighthouse@13.7.0 http://localhost:4321/loganz/ \
  --only-categories=performance,accessibility,seo \
  --output=json --output=html --output-path=docs/lighthouse/home-mobile \
  --chrome-flags="--headless=new --no-sandbox"
```

## 外部链接白名单

运行时仅允许以下来源，静态检查同步执行：

- `https://example.com/`（案例「模拟」外链）
- `https://github.com/0xthree3`
- `https://www.linkedin.com/`（占位主页）
- `https://0xthree3.github.io/loganz/`（canonical / OG）
- `http://www.w3.org/2000/svg`（SVG 命名空间，不会发起网络请求）

无网络字体、统计脚本、图床或任何第三方运行时请求。

## 国际化扩展点

本期仅中文，`<html lang="zh-CN">`。扩展方式：复制 `src/i18n/zh-CN.ts` 为 `en-US.ts`，增加路由前缀与语言切换 UI，数据字段保持语言中立命名（`title`/`summary`/`background` 等），无需改组件结构。本期不实现英文页面与切换。

## 已知限制（本期范围外）

- 无后台/CMS、真实数据库、登录、联系表单、博客、统计、双语 UI、搜索筛选。
- 案例为构建期生成的模拟数据；`link` 固定指向保留域名 `example.com`，页面已标注「模拟」。
- 不包含 sitemap / robots.txt / Person JSON-LD（需求中的可选加分项），未引入相关依赖。
- 简历 PDF 为 ASCII 占位文件，发布前必须替换；OG 图为本地生成的抽象图形，不含文字。
- Pages 工作流尚未推送到 `.github/workflows/`：自动化凭据缺少 `workflow` scope，GitHub 拒绝该路径。工作流正文已随仓库提供于 `docs/pages-workflow.yml`，按上文命令启用即可；其余构建/检查均可本地或 CI 复现。
