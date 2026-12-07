#!/usr/bin/env node
/**
 * 构建后链接检查：内部路由、静态资源、锚点、外链白名单。
 * 依赖 dist/，需先执行 npm run build。
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const BASE = '/loganz';

if (!existsSync(DIST)) {
  console.error('check:links 失败: 缺少 dist/，请先运行 npm run build');
  process.exit(1);
}

const ALLOWED_HOSTS = new Set([
  'example.com',
  'github.com',
  'www.linkedin.com',
  'linkedin.com',
  '0xthree3.github.io',
]);
const errors = [];
const warnings = [];

function walk(directory, predicate, result = []) {
  for (const name of readdirSync(directory)) {
    const full = join(directory, name);
    if (statSync(full).isDirectory()) walk(full, predicate, result);
    else if (predicate(full)) result.push(full);
  }
  return result;
}

const htmlFiles = walk(DIST, (file) => file.endsWith('.html'));
const allFiles = walk(DIST, () => true);

const fileSet = new Set(allFiles.map((file) => relative(DIST, file)));
const urlToFile = new Map();
for (const file of allFiles) {
  const rel = relative(DIST, file).replaceAll('\\', '/');
  if (rel === 'index.html') {
    urlToFile.set(`${BASE}/`, rel);
    urlToFile.set(BASE, rel);
  } else if (rel.endsWith('/index.html')) {
    urlToFile.set(`${BASE}/${rel.slice(0, -'index.html'.length)}`, rel);
    urlToFile.set(`${BASE}/${rel.slice(0, -'/index.html'.length)}`, rel);
  } else if (rel === '404.html') {
    urlToFile.set(`${BASE}/404.html`, rel);
  } else {
    urlToFile.set(`${BASE}/${rel}`, rel);
  }
}

const idsByFile = new Map();
function idsFor(file) {
  if (!idsByFile.has(file)) {
    const html = readFileSync(file, 'utf8');
    const ids = new Set();
    for (const match of html.matchAll(/\sid="([^"]+)"/g)) ids.add(match[1]);
    for (const match of html.matchAll(/\sname="([^"]+)"/g)) ids.add(match[1]);
    idsByFile.set(file, ids);
  }
  return idsByFile.get(file);
}

const cases = JSON.parse(readFileSync(join(ROOT, 'src/data/cases.generated.json'), 'utf8')).cases;
const expectedRoutes = [
  `${BASE}/`,
  ...cases.map((item) => `${BASE}/cases/${item.slug}/`),
  `${BASE}/404.html`,
];
for (const route of expectedRoutes) {
  if (!urlToFile.has(route)) errors.push(`缺少预期路由: ${route}`);
}

const internalLinks = new Set();
const externalLinks = new Set();
let checked = 0;

for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');

  const matches = [
    ...html.matchAll(/\shref="([^"]*)"/g),
    ...html.matchAll(/\ssrc="([^"]*)"/g),
  ];
  for (const match of matches) {
    const raw = match[1].trim();
    checked += 1;
    if (raw === '' || raw === '#') {
      errors.push(`${relative(ROOT, file)}: 空链接或 href="#"`);
      continue;
    }
    if (raw.startsWith('mailto:')) {
      if (raw !== 'mailto:hello@example.com') {
        errors.push(`${relative(ROOT, file)}: 非白名单 mailto: ${raw}`);
      }
      continue;
    }
    if (raw.startsWith('tel:') || raw.startsWith('data:')) continue;
    if (/^https?:/i.test(raw)) {
      let url;
      try {
        url = new URL(raw);
      } catch {
        errors.push(`${relative(ROOT, file)}: 无效外链 ${raw}`);
        continue;
      }
      if (!ALLOWED_HOSTS.has(url.hostname)) {
        errors.push(`${relative(ROOT, file)}: 非白名单外链 ${raw}`);
      }
      externalLinks.add(url.origin);
      continue;
    }
    if (raw.startsWith('#')) {
      const fragment = raw.slice(1);
      if (fragment && !idsFor(file).has(fragment)) {
        errors.push(`${relative(ROOT, file)}: 锚点不存在 #${fragment}`);
      }
      continue;
    }
    if (!raw.startsWith('/')) {
      errors.push(`${relative(ROOT, file)}: 相对路径未使用 withBase(): ${raw}`);
      continue;
    }
    if (!raw.startsWith(`${BASE}/`) && raw !== BASE) {
      errors.push(`${relative(ROOT, file)}: 未带 base 的根路径: ${raw}`);
      continue;
    }
    internalLinks.add(raw);

    const hashIndex = raw.indexOf('#');
    const path = hashIndex >= 0 ? raw.slice(0, hashIndex) : raw;
    const fragment = hashIndex >= 0 ? raw.slice(hashIndex + 1) : '';
    const normalized = path === BASE ? `${BASE}/` : path;
    const targetRel = urlToFile.get(normalized) ?? urlToFile.get(normalized.replace(/\/$/, ''));
    if (!targetRel || !fileSet.has(targetRel)) {
      errors.push(`${relative(ROOT, file)}: 内部链接目标缺失 ${raw}`);
      continue;
    }
    if (fragment && targetRel.endsWith('.html') && !idsFor(join(DIST, targetRel)).has(fragment)) {
      errors.push(`${relative(ROOT, file)}: 目标页面缺少锚点 ${raw}`);
    }
  }
}

if (htmlFiles.length !== expectedRoutes.length) {
  errors.push(`页面数量异常: 实际 ${htmlFiles.length}，预期 ${expectedRoutes.length}`);
}

for (const asset of ['resume.pdf', 'og/og-default.png', 'favicon.svg', 'favicon-32.png', '404.html']) {
  if (!existsSync(join(DIST, asset))) errors.push(`缺少静态资源: ${asset}`);
}
for (const item of cases) {
  if (!existsSync(join(DIST, item.cover.replace(/^[/]+/, '')))) {
    errors.push(`缺少封面: ${item.cover}`);
  }
}

if (warnings.length > 0) {
  for (const warning of warnings) console.warn(`警告: ${warning}`);
}
if (errors.length > 0) {
  console.error('check:links 失败:\n' + errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(
    `check:links OK: ${htmlFiles.length} 个页面，${internalLinks.size} 个内部链接，${externalLinks.size} 个外链域名`,
  );
}
