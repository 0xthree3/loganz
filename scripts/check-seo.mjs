#!/usr/bin/env node
/**
 * 构建后 SEO/语义检查：title/description 唯一、canonical/OG/favicon、单 h1、lang、robots。
 * 依赖 dist/，需先执行 npm run build。
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const SITE = 'https://0xthree3.github.io';
const BASE = '/loganz';

if (!existsSync(DIST)) {
  console.error('check:seo 失败: 缺少 dist/，请先运行 npm run build');
  process.exit(1);
}

const errors = [];

function walk(directory, predicate, result = []) {
  for (const name of readdirSync(directory)) {
    const full = join(directory, name);
    if (statSync(full).isDirectory()) walk(full, predicate, result);
    else if (predicate(full)) result.push(full);
  }
  return result;
}

function decode(value) {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'");
}

function attrs(tag) {
  const result = {};
  for (const match of tag.matchAll(/([a-zA-Z:_-]+)="([^"]*)"/g)) {
    result[match[1]] = decode(match[2]);
  }
  return result;
}

const files = walk(DIST, (file) => file.endsWith('.html'));
const titles = new Map();
const descriptions = new Map();

for (const file of files) {
  const rel = relative(DIST, file).replaceAll('\\', '/');
  const html = readFileSync(file, 'utf8');
  const fail = (message) => errors.push(`${rel}: ${message}`);

  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/);
  const title = titleMatch ? decode(titleMatch[1].trim()) : '';
  if (!title) fail('缺少 title');
  else {
    if (titles.has(title)) fail(`title 与 ${titles.get(title)} 重复`);
    titles.set(title, rel);
  }

  const metas = [...html.matchAll(/<meta\s[^>]*>/g)].map((match) => attrs(match[0]));
  const links = [...html.matchAll(/<link\s[^>]*>/g)].map((match) => attrs(match[0]));
  const meta = (key) =>
    metas.find((item) => item.name === key || item.property === key)?.content ?? '';

  const description = meta('description');
  if (!description) fail('缺少 meta description');
  else {
    const length = [...description].length;
    if (length < 70 || length > 160) fail(`description 长度 ${length}，应为 70–160`);
    if (descriptions.has(description)) fail(`description 与 ${descriptions.get(description)} 重复`);
    descriptions.set(description, rel);
  }

  if (!/<html[^>]*\slang="zh-CN"/.test(html)) fail('html lang 不是 zh-CN');
  const h1Count = (html.match(/<h1[\s>]/g) ?? []).length;
  if (h1Count !== 1) fail(`h1 数量为 ${h1Count}`);

  const expectedPath =
    rel === 'index.html'
      ? `${BASE}/`
      : rel.endsWith('/index.html')
        ? `${BASE}/${rel.slice(0, -'index.html'.length)}`
        : `${BASE}/${rel}`;
  const canonical = links.find((item) => item.rel === 'canonical')?.href ?? '';
  if (canonical !== `${SITE}${expectedPath}`) {
    fail(`canonical 错误: ${canonical || '<缺失>'}`);
  }

  const ogType = meta('og:type');
  if (ogType !== (rel === 'index.html' ? 'website' : 'article') && rel !== '404.html') {
    fail(`og:type 错误: ${ogType || '<缺失>'}`);
  }
  if (rel === '404.html' && !ogType) fail('404 缺少 og:type');
  if (meta('og:title') !== title) fail('og:title 与 title 不一致');
  if (meta('og:description') !== description) fail('og:description 与 description 不一致');
  const ogUrl = meta('og:url');
  if (ogUrl !== `${SITE}${expectedPath}`) fail(`og:url 错误: ${ogUrl || '<缺失>'}`);
  const ogImage = meta('og:image');
  if (!ogImage.startsWith(`${SITE}${BASE}/og/og-default.png`)) {
    fail(`og:image 不是绝对地址: ${ogImage || '<缺失>'}`);
  }
  if (meta('og:image:width') !== '1200' || meta('og:image:height') !== '630') {
    fail('og:image 尺寸元信息错误');
  }
  if (meta('og:locale') !== 'zh_CN') fail('og:locale 错误');
  if (!meta('og:site_name')) fail('缺少 og:site_name');
  if (meta('twitter:card') !== 'summary_large_image') fail('twitter:card 错误');

  const iconSvg = links.find((item) => item.rel === 'icon' && item.type === 'image/svg+xml');
  const iconPng = links.find((item) => item.rel === 'icon' && item.type === 'image/png');
  if (!iconSvg?.href?.includes('/favicon.svg')) fail('缺少 SVG favicon');
  if (!iconPng?.href?.includes('/favicon-32.png')) fail('缺少 PNG favicon');

  const robots = meta('robots');
  if (rel === '404.html') {
    if (!/noindex/.test(robots)) fail('404 缺少 noindex');
  } else if (/noindex/.test(robots)) {
    fail('普通页面不应 noindex');
  }
}

if (files.length !== 14) {
  errors.push(`HTML 页面数量为 ${files.length}，预期 14（首页 + 12 详情 + 404）`);
}

if (errors.length > 0) {
  console.error('check:seo 失败:\n' + errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`check:seo OK: ${files.length} 个页面，title/description 唯一，canonical/OG/favicon 正常`);
}
