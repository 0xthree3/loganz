import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import raw from './cases.generated.json';
import { casesFileSchema } from '@/schemas/case';

const parsed = casesFileSchema.safeParse(raw);

if (!parsed.success) {
  const detail = parsed.error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('; ');
  throw new Error(`[cases] Schema 校验失败: ${detail}`);
}

for (const item of parsed.data.cases) {
  const file = resolve(process.cwd(), 'public', item.cover.replace(/^[/]+/, ''));
  if (!existsSync(file)) {
    throw new Error(`[cases] 封面缺失: ${item.cover}`);
  }
}

export const cases = parsed.data.cases;
export type CaseItem = (typeof cases)[number];
