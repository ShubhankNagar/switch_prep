import { DOCUMENT } from '@angular/common';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { headings } from '../shared/markdown.pipe';
import { CONTENT_READER } from './content.service';
import { modernLink } from './links';
import { Outline } from './models';
import { SITE_URL, SeoService, plainText } from './seo.service';

const outline = { core: [{ id: 'java', notes: [{ slug: 'oop' }, { slug: 'collections' }] }] } as unknown as Outline;

describe('modernLink', () => {
  const cases: [string, string][] = [
    ['/core/java?chapter=2', '/core/java/collections'],
    ['/core/java?view=qa', '/core/java/questions'],
    ['/core/java?view=cards&level=Basic', '/core/java/questions?level=Basic'],
    ['/core/java?qa=q7', '/core/java/questions?qa=q7'],
    ['/guide?section=resume', '/guide/resume'],
    ['/dsa/arrays?x=1', '/dsa/arrays?x=1'],
    ['/core/java?chapter=99', '/core/java?chapter=99'],
  ];
  for (const [old, now] of cases) it(`${old} is ${now}`, () => expect(modernLink(old, outline)).toBe(now));
});

describe('plainText', () => {
  it('drops markdown and code, and cuts at a word', () => {
    expect(plainText('# Title\nUse **a** [map](x) and `key`.\n```java\nint x;\n```\n- one')).toBe('Use a map and key. one');
    const cut = plainText('word '.repeat(80), 50);
    expect(cut.length).toBeLessThanOrEqual(50);
    expect(cut.endsWith('word…')).toBeTrue();
  });
});

describe('headings', () => {
  it('gives sections with the same name different ids', () => {
    expect(headings('## Setup\na\n## Setup\nb').map(h => h.id)).toEqual(['setup', 'setup-2']);
  });
});

@Component({ template: '' })
class Page {}

describe('SeoService', () => {
  let doc: Document;
  const head = (selector: string) => doc.head.querySelector(selector);

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: SITE_URL, useValue: 'https://site.example/app/' },
        { provide: CONTENT_READER, useValue: () => Promise.resolve({ counts: { problems: 7 } }) },
        provideRouter([
          { path: 'dsa', component: Page, data: { seo: { title: 'DSA', description: '{problems} problems', image: 'dsa' } } },
          { path: 'account', component: Page, data: { seo: { title: 'Account', noindex: true } } },
        ]),
      ],
    });
    doc = TestBed.inject(DOCUMENT);
    TestBed.inject(SeoService);
  });

  it('describes a public page and keeps personal ones out of search', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/dsa?company=x');
    TestBed.tick();
    expect(doc.title).toBe('DSA | SwitchPrep');
    expect(head('link[rel=canonical]')?.getAttribute('href')).toBe('https://site.example/app/dsa/');
    expect(head('meta[property="og:image"]')?.getAttribute('content')).toBe('https://site.example/app/og/dsa.png');
    expect(JSON.parse(head('#page-schema')!.textContent!)['@graph'][0]['@type']).toBe('BreadcrumbList');

    await router.navigateByUrl('/account');
    TestBed.tick();
    expect(head('meta[name=robots]')?.getAttribute('content')).toContain('noindex');
    expect(head('link[rel=canonical]')).toBeNull();
    expect(head('#page-schema')).toBeNull();
    expect(head('meta[name=description]')).toBeNull();
  });
});
