import { NextResponse, type NextRequest } from 'next/server';

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const accept = req.headers.get('accept') ?? '';

  // Route explicit *.md doc/error requests to the markdown renderer
  if (
    (pathname.startsWith('/docs/') || pathname.startsWith('/errors/')) &&
    pathname.endsWith('.md')
  ) {
    const url = req.nextUrl.clone();
    url.pathname = '/api/md';
    url.searchParams.set('path', pathname);
    return NextResponse.rewrite(url);
  }

  // Content negotiation: Accept: text/markdown on key HTML pages
  if (
    accept.includes('text/markdown') &&
    (pathname === '/' ||
      pathname === '/pricing' ||
      pathname.startsWith('/docs/') ||
      pathname.startsWith('/errors/'))
  ) {
    const url = req.nextUrl.clone();
    url.pathname = '/api/md';
    url.searchParams.set('path', pathname === '/' ? '/llms.txt' : `${pathname}.md`);
    return NextResponse.rewrite(url);
  }

  const res = NextResponse.next();
  if (pathname === '/') {
    res.headers.append('Link', '</llms.txt>; rel="alternate"; type="text/markdown"');
    res.headers.append('Link', '</SKILL.md>; rel="describedby"; type="text/markdown"');
  } else if (pathname === '/pricing') {
    res.headers.append('Link', '</pricing.md>; rel="alternate"; type="text/markdown"');
  } else if (pathname.startsWith('/docs/') && !pathname.endsWith('.md')) {
    res.headers.append('Link', `<${pathname}.md>; rel="alternate"; type="text/markdown"`);
  }
  return res;
}

export const config = {
  matcher: ['/', '/pricing', '/docs/:path*', '/errors/:path*']
};
