import { placements, type Placement } from '@/lib/adsense';

export function GET(request: Request) {
  const slot = new URL(request.url).searchParams.get('slot') ?? 'bottom';
  const unit = Object.hasOwn(placements, slot) ? placements[slot as Placement] : null;
  if (!unit || request.headers.get('sec-fetch-dest') !== 'iframe' ||
      request.headers.get('sec-fetch-site') !== 'same-origin') {
    return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  }

  // Give the loader a real publisher URL while isolating it from the tool.
  const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8">
    <title>Advertisement</title>
    <style>
      html, body { margin: 0; width: 100%; height: 100%; overflow: hidden; }
      body { line-height: 0; }
      iframe, img { display: block; border: 0; }
    </style>
  </head>
  <body>
    ${unit.html}
    <script>
      // An empty HTTP 200 from the provider leaves only the setup scripts.
      window.addEventListener('load', () => {
        setTimeout(() => {
          const creative = Array.from(document.querySelectorAll('iframe, img, video, canvas'))
            .some(element => element.offsetWidth >= 100 && element.offsetHeight >= 40);
          if (!creative) parent.postMessage('swift-banner-empty', '*');
        }, 8000);
      });
    </script>
  </body>
</html>`;

  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      'Content-Security-Policy':
        "frame-ancestors 'self'; sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox",
    },
  });
}
