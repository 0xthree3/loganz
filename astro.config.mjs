import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';

// site/base 是部署路径的唯一来源；所有内部 URL 经 src/lib/url.ts 的 withBase()。
export default defineConfig({
  site: 'https://0xthree3.github.io',
  base: '/loganz',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [tailwind({ applyBaseStyles: false })],
});
