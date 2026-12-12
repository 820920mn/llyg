export const runtime = 'edge';
import { getRequestContext } from '@cloudflare/next-on-pages';

// 保留字（静态路由/API），这些不能被当作短码
const RESERVED = new Set([
  'login', 'admin', 'list', 'api', 'file', 'img', 'favicon.ico',
  'robots.txt', 'sitemap.xml', 'cfile', 'rfile', 'tg', 'tencent', 'ip', 'total'
]);

export async function GET(request, { params }) {
  const code = params.short;
  if (!code || RESERVED.has(code.toLowerCase())) {
    return new Response('Not Found', { status: 404 });
  }
  const { env } = getRequestContext();
  if (!env.IMG) {
    return new Response('Not Found', { status: 404 });
  }
  try {
    // 确保表存在（兼容尚未上传过、表未建的情况）
    await env.IMG.prepare(`CREATE TABLE IF NOT EXISTS short_links (
      code TEXT PRIMARY KEY,
      file_id TEXT NOT NULL,
      created TEXT
    )`).run();
    const row = await env.IMG.prepare(
      'SELECT file_id FROM short_links WHERE code = ?'
    ).bind(code).first();
    if (row && row.file_id) {
      const origin = new URL(request.url).origin;
      return Response.redirect(`${origin}/api/cfile/${row.file_id}`, 302);
    }
  } catch (e) {
    // 查库失败不影响，返回 404
  }
  return new Response('Not Found', { status: 404 });
}
