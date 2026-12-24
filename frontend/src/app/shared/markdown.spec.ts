import { MarkdownPipe } from './markdown.pipe';

describe('MarkdownPipe', () => {
  const md = new MarkdownPipe();

  it('keeps placeholders and generics visible instead of treating them as HTML', () => {
    expect(md.transform('Hi <Name>, use a Map<String, Bean>.')).toContain('Hi &lt;Name&gt;, use a Map&lt;String, Bean&gt;.');
    expect(md.transform('<document>\ntext\n</document>')).toContain('&lt;document&gt;');
  });

  it('opens links to this site in the same tab', () => {
    expect(md.transform('[a](#/labs)')).not.toContain('target');
    expect(md.transform('[a](https://example.com)')).toContain('target="_blank"');
  });
});
