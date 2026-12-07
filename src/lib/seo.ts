import { profile } from '@/config/profile';
import { ui } from '@/i18n/zh-CN';

export interface CaseSeoInput {
  title: string;
  summary: string;
  role: string;
  year: number;
}

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));
}

const site = { name: profile.name, title: profile.title };

export const homeTitle = fill(ui.seo.homeTitle, site);
export const homeDescription = ui.seo.homeDescription;

export function caseTitle(item: CaseSeoInput): string {
  return fill(ui.seo.pageTitle, { page: item.title, ...site });
}

export function caseDescription(item: CaseSeoInput): string {
  return fill(ui.seo.caseDescription, {
    title: item.title,
    summary: item.summary,
    role: item.role,
    year: item.year,
  });
}

export const notFoundTitle = fill(ui.seo.notFoundTitle, site);
export const notFoundDescription = ui.notFound.description;
