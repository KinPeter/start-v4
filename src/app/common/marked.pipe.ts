import { Pipe, PipeTransform } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { marked } from 'marked';
import { escapeHtml, highlightCode } from '../utils/code-highlighter';

marked.use({
  renderer: {
    code({ text, lang }) {
      const language = (lang ?? '').match(/^\S*/)?.[0] ?? '';
      const classAttr = language ? ` class="language-${escapeHtml(language)}"` : '';
      const content = highlightCode(text.replace(/\n+$/, ''), language);
      return `<pre><code${classAttr}>${content}\n</code></pre>\n`;
    },
  },
});

@Pipe({
  name: 'marked',
})
export class MarkedPipe implements PipeTransform {
  constructor(private sanitizer: DomSanitizer) {}

  transform(value: string): SafeHtml {
    if (value && value.length) {
      return this.sanitizer.bypassSecurityTrustHtml(marked(value) as string);
    }
    return value;
  }
}
