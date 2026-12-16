import { highlightCode } from './code-highlighter';

describe('Code highlighter', () => {
  it('should escape HTML-significant characters', () => {
    expect(highlightCode('a < b && c > d', undefined)).toEqual(
      '<span class="tok-command">a</span> &lt; b &amp;&amp; c &gt; d'
    );
  });

  it('should highlight keywords, strings and line comments in script languages', () => {
    expect(highlightCode('const s = "hi"; // done', 'js')).toEqual(
      '<span class="tok-keyword">const</span> s = ' +
        '<span class="tok-string">&quot;hi&quot;</span>; ' +
        '<span class="tok-comment">// done</span>'
    );
  });

  it('should highlight keywords and hash comments in python', () => {
    expect(highlightCode('def f(): # call', 'py')).toEqual(
      '<span class="tok-keyword">def</span> <span class="tok-command">f</span>(): ' +
        '<span class="tok-comment"># call</span>'
    );
  });

  it('should highlight tags and attributes in markup languages', () => {
    expect(highlightCode('<div class="x">', 'html')).toEqual(
      '<span class="tok-tag">&lt;div</span> <span class="tok-attr">class</span>=' +
        '<span class="tok-string">&quot;x&quot;</span>&gt;'
    );
  });

  it('should highlight decimal and hex numbers', () => {
    expect(highlightCode('0xFF 1.5 42', undefined)).toEqual(
      '<span class="tok-number">0xFF</span> <span class="tok-number">1.5</span> ' +
        '<span class="tok-number">42</span>'
    );
  });

  it('should highlight numbers with units', () => {
    expect(highlightCode('lb_try_duration 10s', undefined)).toEqual(
      '<span class="tok-command">lb_try_duration</span> <span class="tok-number">10s</span>'
    );
  });

  it('should highlight line-leading commands and directives', () => {
    expect(highlightCode('  reverse_proxy localhost:4218', undefined)).toEqual(
      '  <span class="tok-command">reverse_proxy</span> localhost:' +
        '<span class="tok-number">4218</span>'
    );
  });

  it('should highlight call sites', () => {
    expect(highlightCode('foo(1)', undefined)).toEqual(
      '<span class="tok-command">foo</span>(<span class="tok-number">1</span>)'
    );
  });

  it('should highlight quoted keys followed by a colon', () => {
    expect(highlightCode('"name": "x", "limit": 200000', 'json')).toEqual(
      '<span class="tok-key">&quot;name&quot;</span>: ' +
        '<span class="tok-string">&quot;x&quot;</span>, ' +
        '<span class="tok-key">&quot;limit&quot;</span>: ' +
        '<span class="tok-number">200000</span>'
    );
  });

  it('should not highlight keywords in unknown languages', () => {
    expect(highlightCode('const x', 'brainfuck')).toEqual(
      '<span class="tok-command">const</span> x'
    );
  });

  it('should treat blocks without a language as shell', () => {
    expect(highlightCode('# hi', undefined)).toEqual('<span class="tok-comment"># hi</span>');
  });
});
