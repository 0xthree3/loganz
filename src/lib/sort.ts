import type { Experience } from '@/config/profile';

const endKey = (item: Experience): string => item.end ?? '9999-12';

/** 结束时间倒序（“至今”最前），结束相同按开始时间倒序。 */
export function sortExperience(items: readonly Experience[]): Experience[] {
  return [...items].sort((a, b) => {
    if (endKey(a) !== endKey(b)) return endKey(a) < endKey(b) ? 1 : -1;
    if (a.start !== b.start) return a.start < b.start ? 1 : -1;
    return 0;
  });
}

export function formatMonth(value: string): string {
  return value.replace('-', '.');
}
