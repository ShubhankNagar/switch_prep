/* Runs after `ng build` (npm run build). Angular has written an HTML file for every study page; this adds what a static
   host needs around them: pages for the personal routes, 404.html, sitemap.xml, robots.txt, a content security policy
   and the service worker's file list. The order matters: the service worker records a hash of each file, so it comes last. */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist/frontend/browser');
const siteUrl = (process.env.SITE_URL || 'http://localhost:4200').replace(/\/*$/, '/');
const read = f => readFile(join(out, f), 'utf8');
async function write(f, text) {
  await mkdir(dirname(join(out, f)), { recursive: true });
  await writeFile(join(out, f), text);
}

const shell = (await read('index.csr.html')).replace('</title>', '</title>\n  <meta name="robots" content="noindex, follow">');
await write('index.csr.html', shell);

// Personal pages have nothing to prerender, but a static host answers 404 for an address without a file.
const { days } = JSON.parse(await read('content/plan.json'));
const sprint = JSON.parse(await read('content/ai-sprint.json'));
const outline = JSON.parse(await read('content/outline.json'));
// address: the name in the browser tab until the app has loaded
const personal = [
  ['dashboard', 'Dashboard'], ['habits', 'Daily routine'], ['revision', 'Revision list'], ['account', 'Account and data'],
  ...days.map(d => [`plan/${d.day}`, `Day ${d.day}`]),
  ...sprint.days.map(d => [`ai-sprint/${d.day}`, `AI sprint day ${d.day}`]),
  ...outline.core.map(s => [`core/${s.id}/flashcards`, `${s.name ?? s.title} flashcards`]),
];
const titled = title => shell.replace(/<title>[^<]*/, () => `<title>${title.replace(/&/g, '&amp;').replace(/</g, '&lt;')} | SwitchPrep`);
await Promise.all(personal.map(([p, title]) => write(`${p}/index.html`, titled(title))));
await write('404.html', titled('Page not found'));

const pages = (await readdir(out, { recursive: true })).filter(f => f.endsWith('.html') && f !== 'privacy.html');
const html = new Map(await Promise.all(pages.map(async f => [f, await read(f)])));

// every page that search engines may list, by its own canonical address
const listed = [...html.values()].map(h => /<link rel="canonical" href="([^"]+)"/.exec(h)?.[1]).filter(Boolean).sort();
if (new Set(listed).size !== listed.length) throw new Error('Two pages have the same canonical address');
const stray = listed.find(u => !u.startsWith(siteUrl));
if (stray) throw new Error(`Canonical address ${stray} is not under ${siteUrl}`);
await write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`
  + listed.map(u => `<url><loc>${u}</loc></url>`).join('\n') + '\n</urlset>\n');
await write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${siteUrl}sitemap.xml\n`);

// Content security policy. Scripts may come from this site and Google sign-in only; inline ones are listed by hash.
const api = /SWITCHPREP_API = '([^']+)'/.exec(await read('config.js'))?.[1];
const connect = ["'self'", 'https://accounts.google.com/gsi/', ...(api ? [new URL(api).origin] : [])].join(' ');
const policy = hashes => [
  "default-src 'self'", `script-src 'self' https://accounts.google.com/gsi/client ${hashes.join(' ')}`,
  "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style", "img-src 'self' data: https:", "font-src 'self'",
  `connect-src ${connect}`, 'frame-src https://accounts.google.com/gsi/', "worker-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'",
].join('; ');
const verification = process.env.GOOGLE_SITE_VERIFICATION?.replace(/[^\w-]/g, '');
await Promise.all([...html].map(([f, text]) => {
  const hashes = [...text.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/)[^>]*>([\s\S]*?)<\/script>/g)]
    .map(m => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
  let head = `<meta http-equiv="Content-Security-Policy" content="${policy([...new Set(hashes)])}">`;
  if (verification && f === 'index.html') head += `\n  <meta name="google-site-verification" content="${verification}">`;
  return write(f, text.replace(/<meta charset="utf-8">/i, m => `${m}\n  ${head}`));
}));

await cp(join(root, 'node_modules/@angular/service-worker/ngsw-worker.js'), join(out, 'ngsw-worker.js'));
const base = /<base href="([^"]+)"/.exec(shell)[1];
execFileSync(process.execPath, [join(root, 'node_modules/@angular/service-worker/ngsw-config.js'), relative(root, out), 'ngsw-config.json', base], { cwd: root });

console.log(`${html.size} pages, ${listed.length} in the sitemap for ${siteUrl}`);
