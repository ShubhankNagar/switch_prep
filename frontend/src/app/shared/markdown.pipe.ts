import { Pipe, PipeTransform } from '@angular/core';
import { Marked, Tokens, TokensList } from 'marked';
import { modernLink } from '../core/links';
import hljs from 'highlight.js/lib/core';
import java from 'highlight.js/lib/languages/java';
import python from 'highlight.js/lib/languages/python';
import sql from 'highlight.js/lib/languages/sql';
import typescript from 'highlight.js/lib/languages/typescript';
import javascript from 'highlight.js/lib/languages/javascript';
import bash from 'highlight.js/lib/languages/bash';
import json from 'highlight.js/lib/languages/json';
import yaml from 'highlight.js/lib/languages/yaml';
import xml from 'highlight.js/lib/languages/xml';

hljs.registerLanguage('java', java);
hljs.registerLanguage('python', python);
hljs.registerLanguage('sql', sql);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('ts', typescript);
hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('js', javascript);
hljs.registerLanguage('bash', bash);
hljs.registerLanguage('shell', bash);
hljs.registerLanguage('json', json);
hljs.registerLanguage('yaml', yaml);
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('html', xml);

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const sitePath = (link: string) => {
  const [path, query] = modernLink(link).slice(1).split('?');
  return `${path}/${query ? '?' + query : ''}`;
};

/** Some texts start their sections at "###". They are raised so every text starts at h2, below the page's own h1. */
function tokens(markdown: string): TokensList {
  const list = marked.lexer(markdown);
  const found = list.filter((t): t is Tokens.Heading => t.type === 'heading');
  const top = Math.min(...found.map(h => h.depth));
  if (found.length && top !== 2) found.forEach(h => (h.depth = Math.min(6, h.depth - top + 2)));
  return list;
}

/** The sections of a text, with the ids their anchors use. */
export function headings(markdown: string): { id: string; title: string }[] {
  const seen = new Map<string, number>();
  return tokens(markdown).filter((t): t is Tokens.Heading => t.type === 'heading' && t.depth === 2).map(t => {
    const title = t.text.replace(/[*`_]/g, '');
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
    const n = (seen.get(slug) ?? 0) + 1;
    seen.set(slug, n);
    return { id: n > 1 ? `${slug}-${n}` : slug, title };
  });
}

/** Rendering a page of answers costs real time, and prev/next, tabs and hydration ask for the same texts again. */
const cache = new Map<string, string>();
function cached(key: string, render: () => string): string {
  let html = cache.get(key);
  if (html === undefined) {
    if (cache.size > 600) cache.clear();
    cache.set(key, (html = render()));
  }
  return html;
}

const marked = new Marked({
  gfm: true,
  breaks: false,
  renderer: {
    code({ text, lang }) {
      const language = (lang ?? '').trim().split(/\s/)[0];
      const body = language && hljs.getLanguage(language)
        ? hljs.highlight(text, { language }).value
        : escapeHtml(text);
      return `<pre class="code"><code class="hljs">${body}</code></pre>`;
    },
    // the content has no real HTML, only text such as "Hi <Name>" or Map<String, Bean>, which must stay visible
    html({ text }) {
      return escapeHtml(text);
    },
    link({ href, text }) {
      // a page of this site: relative, so it resolves against <base href>; App opens it without a page load
      if (href.startsWith('#/')) return `<a href="${sitePath(href.slice(1))}">${text}</a>`;
      return `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;
    },
  },
});

/** Renders markdown (with syntax-highlighted code blocks) to HTML. Angular sanitizes the result. */
@Pipe({ name: 'md' })
export class MarkdownPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return value ? cached(value, () => marked.parser(tokens(value))) : '';
  }
}

/** Highlights a raw code string (used for solutions stored without markdown fences). */
@Pipe({ name: 'code' })
export class CodePipe implements PipeTransform {
  transform(value: string | null | undefined, language = 'java'): string {
    if (!value) return '';
    const v = value.trim();
    if (v.startsWith('```')) return marked.parse(v) as string;
    // Some final-round solutions are SQL queries rather than Java.
    if (/^(--|select\b|with\b)/i.test(v)) language = 'sql';
    return cached(`${language}\n${v}`, () => {
      const body = hljs.getLanguage(language) ? hljs.highlight(v, { language }).value : escapeHtml(v);
      return `<pre class="code"><code class="hljs">${body}</code></pre>`;
    });
  }
}
