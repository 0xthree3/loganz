#!/usr/bin/env node
/**
 * 内容安全检查：敏感信息、真实机构、非白名单外链、无效链接形态。
 * 扫描配置/字典/生成数据/封面，dist 存在时再扫全部 HTML。
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const hits = [];

function walk(directory, predicate, result = []) {
  for (const name of readdirSync(directory)) {
    const full = join(directory, name);
    if (statSync(full).isDirectory()) walk(full, predicate, result);
    else if (predicate(full)) result.push(full);
  }
  return result;
}

const files = [
  join(ROOT, 'src/config/profile.ts'),
  join(ROOT, 'src/i18n/zh-CN.ts'),
  join(ROOT, 'src/data/cases.generated.json'),
  ...walk(join(ROOT, 'public/covers'), (file) => file.endsWith('.svg')),
];

const dist = join(ROOT, 'dist');
if (existsSync(dist)) {
  files.push(...walk(dist, (file) => file.endsWith('.html')));
}

const ALLOWED_EMAIL = 'hello@example.com';
const ALLOWED_HOSTS = new Set([
  'example.com',
  'github.com',
  'www.linkedin.com',
  'linkedin.com',
  '0xthree3.github.io',
  'www.w3.org',
]);
const REAL_ORGS = [
  '腾讯',
  '阿里巴巴',
  '字节跳动',
  '百度',
  '京东',
  '美团',
  '小米',
  '华为',
  '网易',
  '滴滴',
  '拼多多',
  '清华大学',
  '北京大学',
  '复旦大学',
  '上海交通大学',
  '浙江大学',
  '中国移动',
  '中国联通',
  '中国电信',
];
const SECRET_PATTERNS = [
  'BEGIN RSA PRIVATE KEY',
  'BEGIN PRIVATE KEY',
  'PRIVATE KEY',
  'ghp_',
  'AKIA',
  'password=',
  'passwd=',
  'token=',
  'secret=',
  '住址',
  '身份证',
  '银行卡',
  '密码',
  '密钥',
];

function report(file, line, type, snippet) {
  hits.push(`${relative(ROOT, file)}:${line} ${type} ${snippet}`);
}

for (const file of files) {
  if (!existsSync(file)) continue;
  const content = readFileSync(file, 'utf8');
  const lines = content.split('\n');
  lines.forEach((line, index) => {
    const lineNo = index + 1;

    if (/(?<!\d)1[3-9]\d{9}(?!\d)/.test(line)) {
      report(file, lineNo, '手机号', '1**-****-****');
    }
    if (/(?<!\d)\d{17}[\dXx](?!\d)/.test(line)) {
      report(file, lineNo, '身份证', '[18 位数字]');
    }
    if (/(?<!\d)\d{16,19}(?!\d)/.test(line)) {
      report(file, lineNo, '银行卡', '[16–19 位数字]');
    }

    const emails = line.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) ?? [];
    for (const email of emails) {
      if (email.toLowerCase() !== ALLOWED_EMAIL) {
        report(file, lineNo, '非白名单邮箱', email);
      }
    }

    const urls = line.match(/\bhttps?:\/\/[^\s"'<>()]+/g) ?? [];
    for (const rawUrl of urls) {
      const url = rawUrl.replace(/[.,;:!?。，、）)\]]+$/, '');
      let parsed;
      try {
        parsed = new URL(url);
      } catch {
        report(file, lineNo, '无效 URL', url);
        continue;
      }
      if (!ALLOWED_HOSTS.has(parsed.hostname)) {
        report(file, lineNo, '非白名单外链', url);
      } else if (parsed.hostname === 'github.com' && !/^\/0xthree3(?:[/?#]|$)/.test(parsed.pathname)) {
        report(file, lineNo, '非白名单 GitHub 路径', url);
      }
    }

    for (const org of REAL_ORGS) {
      if (line.includes(org)) report(file, lineNo, '真实机构', org);
    }
    for (const secret of SECRET_PATTERNS) {
      if (line.includes(secret)) report(file, lineNo, '敏感词/凭据', secret);
    }
    if (/href=["']#["']/.test(line) || /href=["']['"]/.test(line)) {
      report(file, lineNo, '无效链接', 'href="#" 或 href=""');
    }
    if (/javascript:/i.test(line)) {
      report(file, lineNo, '无效链接', 'javascript:');
    }
  });
}

if (hits.length > 0) {
  console.error('check:content 失败:\n' + hits.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`check:content OK: 扫描 ${files.length} 个文件，无敏感信息/非白名单外链`);
}
