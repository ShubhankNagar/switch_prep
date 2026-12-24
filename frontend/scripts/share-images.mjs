/* Draws the share cards (public/og), app icons (public/icons) and favicon.ico (from favicon.svg) with the site's own drawings and fonts.
   Run by hand after changing a drawing or the brand: `npm run build && npm run images`. Needs Google Chrome or Chromium. */
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = join(root, 'dist/frontend/browser');
const run = promisify(execFile);
const chrome = process.env.CHROME_BIN || 'google-chrome';

// file name: [page to take the drawing from, colour, title, one line]
const CARDS = {
  home: ['plan', '#5b78dc', 'Your next company is 74 days away', 'Free prep for Java and AI engineer interviews'],
  plan: ['plan', '#5b78dc', '60-day Java interview plan', 'Then 14 days of real interview questions'],
  dsa: ['dsa', '#2f9d8c', 'Coding problems by pattern', 'Hints in steps and Java solutions'],
  sd: ['system-design', '#d9774f', 'System design', 'Concepts, case studies and machine coding'],
  core: ['core', '#8a6fd8', 'Core subjects', 'The short answer to say first, then the detail'],
  final: ['final-round', '#5b9a56', 'Final round', 'Two weeks of questions from real interviews'],
  ai: ['ai', '#bd68ac', 'AI engineer course', 'From tokens to agents, with projects'],
  career: ['ai-career', '#5b9a56', 'AI engineer jobs', 'What companies ask for and what they pay'],
  labs: ['labs', '#2f9d8c', 'Python labs', 'Write and test AI engineering code in your browser'],
  focus: ['focus', '#5b78dc', 'High-yield focus', 'What to study when time is short'],
  traps: ['traps', '#c98d2c', 'Interview traps', 'What most people say, and what to say instead'],
  rounds: ['rounds', '#d9625c', 'Interview rounds', 'How each round is scored and where people fail'],
  mock: ['mock', '#d9625c', 'Mock interview', 'Answer out loud against a timer'],
  guide: ['guide', '#7d86ad', 'Job switch guide', 'Resume, applications, notice period and salary'],
};
const file = p => pathToFileURL(join(root, 'node_modules', p)).href;
const FONTS = `@font-face { font-family: A; font-weight: 100 900; font-stretch: 62% 125%; src: url(${file('@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2')}) }`;
/* The home card shows the tower itself: a picture of the home page scene at 1200 x 630, taken with the plan at day 46. */
const TOWER = pathToFileURL(join(root, 'scripts/tower.webp')).href;

async function card([page, colour, title, line]) {
  const html = await readFile(join(site, page, 'index.html'), 'utf8');
  const art = /<app-section-art[^>]*>(<svg.*?<\/svg>)/s.exec(html)?.[1];
  if (!art) throw new Error(`No drawing on /${page}`);
  return `<!doctype html><meta charset="utf-8"><style>${FONTS}
    :root { --sec: ${colour}; --deep: color-mix(in oklab, var(--sec) 72%, #1b2352); --wall: color-mix(in oklab, var(--sec) 26%, #fdf6ee) }
    body { margin: 0; width: 1200px; height: 630px; box-sizing: border-box; padding: 60px 72px 68px; display: grid; grid-template: auto 1fr / 560px 1fr; gap: 0 64px; color: #fff; overflow: hidden; font-family: A;
      background: ${page === 'plan' && line === CARDS.home[3] ? `linear-gradient(90deg, rgba(35, 41, 105, .8), transparent 60%), url(${TOWER})` : colour === '#d9774f' ? 'linear-gradient(118deg, #453a8a, #7c4170 55%, #9c4f43)' : colour === '#c98d2c' ? 'linear-gradient(118deg, #453a8a, #76446c 55%, #8f5a35)'
        : 'linear-gradient(118deg, color-mix(in oklab, var(--sec) 26%, #2b3580), color-mix(in oklab, var(--sec) 48%, #343284))'} }
    .brand { display: flex; align-items: center; gap: 16px; font-size: 34px; font-weight: 700; font-stretch: 112% }
    .words { grid-column: 1; align-self: end }
    h1 { margin: 0; font-size: 68px; line-height: 1.03; font-weight: 750; font-stretch: 122%; letter-spacing: -.025em; text-wrap: balance }
    p { margin: 24px 0 0; font-size: 28px; line-height: 1.35; font-weight: 500 }
    .plate { grid-column: 2; align-self: end; border: 14px solid #f3e6df; border-radius: 16px; padding: 24px 28px; box-shadow: 0 9px 0 #d9c5c2, 0 30px 50px -14px rgba(20, 24, 70, .55);
      background: linear-gradient(118deg, transparent 46%, rgba(255, 255, 255, .3) 46.5% 60%, transparent 60.5%), linear-gradient(color-mix(in oklab, var(--sec) 13%, #fff9ee), color-mix(in oklab, var(--sec) 40%, #fdf3ee)) }
    .plate svg { display: block; width: 100%; height: auto; overflow: visible; stroke-linecap: round; stroke-linejoin: round }
    .f { fill: var(--deep) } .m { fill: color-mix(in oklab, var(--deep) 58%, var(--wall)) } .s { fill: color-mix(in oklab, var(--deep) 30%, var(--wall)) } .k { fill: #ffd98f } .bg { fill: var(--wall) }
    .l { stroke: color-mix(in oklab, var(--deep) 50%, var(--wall)); stroke-width: 2.5 } .ls { stroke: var(--deep); stroke-width: 3.5 } .kl { stroke: #fff; stroke-width: 3 } .dash { stroke-dasharray: 2 7; stroke-width: 3 }
    </style><div class="brand">${MARK(48)}SwitchPrep</div><div class="words"><h1>${title}</h1><p>${line}</p></div>${line === CARDS.home[3] ? '' : `<div class="plate">${art}</div>`}`;
}
/** The brand mark. Maskable icons keep it inside the middle 80% because phones cut them to their own shape. */
const MARK = size => `<svg width="${size}" height="${size}" viewBox="4 4 24 24"><rect x="5" y="16" width="9" height="11" rx="1" fill="#93a1ee"/><rect x="16" y="5" width="11" height="22" rx="1" fill="#ffc65c"/>
  <path d="M18.5 9.5h2.3M22.2 9.5h2.3M18.5 14.5h2.3M22.2 14.5h2.3M18.5 19.5h2.3M22.2 19.5h2.3M7.5 20.5h4" stroke="#2f3b88" stroke-width="2.6"/></svg>`;
const icon = (size, share, round) => `<!doctype html><style>body { margin: 0; width: ${size}px; height: ${size}px }
  i { display: grid; place-items: center; width: 100%; height: 100%; background: linear-gradient(#3d4aa0, #28337e); border-radius: ${round ? '22%' : 0}; overflow: hidden }</style><i>${MARK(Math.round(size * share / 100))}</i>`;

const shots = [
  ...await Promise.all(Object.entries(CARDS).map(async ([name, c]) => [`og/${name}.png`, 1200, 630, await card(c)])),
  ['icons/icon-192.png', 192, 192, icon(192, 74, true)], ['icons/icon-512.png', 512, 512, icon(512, 74, true)],
  ['icons/maskable-512.png', 512, 512, icon(512, 56, false)], ['icons/apple-touch-icon.png', 180, 180, icon(180, 66, false)],
];
const tmp = await mkdtemp(join(tmpdir(), 'switchprep-images-'));
try {
  const work = [...shots];
  // a few browsers at a time
  await Promise.all([1, 2, 3, 4].map(async n => {
    for (let s; (s = work.shift());) {
      const [name, w, h, html] = s;
      const page = join(tmp, `${n}.html`);
      await writeFile(page, html);
      const args = ['--headless=new', '--no-first-run', '--hide-scrollbars', '--allow-file-access-from-files', '--default-background-color=00000000',
        `--user-data-dir=${join(tmp, 'p' + n)}`, `--window-size=${w},${h}`, `--screenshot=${join(root, 'public', name)}`, pathToFileURL(page).href];
      // Chrome sometimes does not exit after a screenshot; a second try has always worked
      await run(chrome, args, { timeout: 15_000, killSignal: 'SIGKILL' }).catch(() => run(chrome, args, { timeout: 15_000, killSignal: 'SIGKILL' }));
      console.log(name);
    }
  }));

  // favicon.ico: favicon.svg at three sizes. Google and older browsers ask for the .ico, so it must never fall behind the .svg.
  const svg = `data:image/svg+xml;base64,${(await readFile(join(root, 'public/favicon.svg'))).toString('base64')}`;
  const page = join(tmp, 'ico.html');
  await writeFile(page, `<!doctype html><img src="${svg}"><script>onload = () => { document.body.textContent = [16, 32, 48].map(n => {
    const c = Object.assign(document.createElement('canvas'), { width: n, height: n });
    c.getContext('2d').drawImage(document.images[0], 0, 0, n, n); return n + ':' + c.toDataURL().split(',')[1] }).join(' ') }</script>`);
  const args = ['--headless=new', '--no-first-run', `--user-data-dir=${join(tmp, 'ico')}`, '--dump-dom', pathToFileURL(page).href];
  const { stdout } = await run(chrome, args, { timeout: 15_000, killSignal: 'SIGKILL' }).catch(() => run(chrome, args, { timeout: 15_000, killSignal: 'SIGKILL' }));
  const images = [...stdout.matchAll(/\b(16|32|48):([\w+/=]+)/g)].map(m => [+m[1], Buffer.from(m[2], 'base64')]);
  if (images.length !== 3) throw new Error('favicon.ico was not drawn');
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(([n, png], i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(n, at);
    head.writeUInt8(n, at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(png.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += png.length;
  });
  await writeFile(join(root, 'public/favicon.ico'), Buffer.concat([head, ...images.map(([, png]) => png)]));
  console.log('favicon.ico');
} finally {
  await rm(tmp, { recursive: true, force: true });
}
