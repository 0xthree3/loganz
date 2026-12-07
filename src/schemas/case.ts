import { z } from 'zod';

export const CASE_COUNT = 12;

export const TAG_POOL = [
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
] as const;

export const ROLE_POOL = [
  '前端负责人',
  '全栈开发',
  'DevOps 工程师',
  '平台工程师',
  '技术负责人',
] as const;

export const caseSchema = z
  .object({
    id: z.string().regex(/^case-(0[1-9]|1[0-2])$/),
    slug: z.string().min(2).max(48).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    title: z.string().min(6).max(30),
    summary: z.string().min(40).max(100),
    tags: z.array(z.enum(TAG_POOL)).min(2).max(4),
    year: z.number().int().min(2021).max(2026),
    role: z.enum(ROLE_POOL),
    stack: z.array(z.string().min(1).max(24)).min(3).max(6),
    cover: z.string().regex(/^[/]covers[/]case-(0[1-9]|1[0-2])[.]svg$/),
    highlights: z.array(z.string().min(8).max(40)).min(2).max(4),
    link: z
      .string()
      .url()
      .refine((value) => value === 'https://example.com/', {
        message: 'link 必须是模拟地址 https://example.com/',
      }),
    background: z.string().min(80).max(200),
    responsibilities: z.array(z.string().min(8).max(60)).min(2).max(4),
  })
  .strict();

export const casesFileSchema = z
  .object({
    schemaVersion: z.literal(1),
    seed: z.literal(20261207),
    cases: z.array(caseSchema).length(CASE_COUNT),
  })
  .strict()
  .superRefine((file, ctx) => {
    const ids = new Set<string>();
    const slugs = new Set<string>();
    for (const [index, item] of file.cases.entries()) {
      if (ids.has(item.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['cases', index, 'id'],
          message: 'id 重复',
        });
      }
      if (slugs.has(item.slug)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['cases', index, 'slug'],
          message: 'slug 重复',
        });
      }
      ids.add(item.id);
      slugs.add(item.slug);
      if (item.cover !== `/covers/${item.id}.svg`) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['cases', index, 'cover'],
          message: 'cover 必须与 id 对应',
        });
      }
    }
    const tagCount = (tag: string): number =>
      file.cases.filter((item) => item.tags.some((t) => t === tag)).length;
    if (tagCount('前端') < 3 || tagCount('DevOps') < 3) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['cases'],
        message: '前端/DevOps 方向各需至少 3 条案例',
      });
    }
  });
