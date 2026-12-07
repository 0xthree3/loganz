const BASE = import.meta.env.BASE_URL.replace(/[/]+$/, ''); // '/loganz'
const EXTERNAL = /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i;

/**
 * 内部路径统一入口。外部 URL、协议链接与纯锚点原样返回。
 * withBase('/') -> '/loganz/'，withBase('/#cases') -> '/loganz/#cases'
 */
export function withBase(path = '/'): string {
  if (EXTERNAL.test(path)) return path;
  const clean = path.replace(/^[/]+/, '');
  return clean ? `${BASE}/${clean}` : `${BASE}/`;
}

export function absoluteUrl(path: string, site: URL | undefined): string {
  if (!site) return withBase(path);
  return new URL(withBase(path), site).href;
}
