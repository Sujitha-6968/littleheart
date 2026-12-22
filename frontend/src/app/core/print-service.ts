import { Injectable, inject } from '@angular/core';
import { I18n } from './i18n';

export interface PrintSection {
  heading: string;
  lines?: string[];
  headers?: string[];
  rows?: string[][];
}

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const STYLES = `
  body { font-family: system-ui, sans-serif; color: #1f2a44; padding: 32px; max-width: 820px; margin: auto; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  h2 { font-size: 15px; margin: 24px 0 8px; padding-bottom: 4px; border-bottom: 2px solid #e0525e; }
  .meta, .empty { color: #667090; font-size: 12px; }
  ul { margin: 0; padding-left: 18px; line-height: 1.6; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid #ddd; }
  th { background: #f6eee7; }
`;

/**
 * Generates a clean, printable page ("Save as PDF" in the print dialog).
 * Zero dependencies and no layout engine to maintain; every cell is HTML-escaped.
 * Headings and footer follow the active UI language.
 */
@Injectable({ providedIn: 'root' })
export class PrintService {
  private readonly i18n = inject(I18n);

  open(title: string, sections: PrintSection[]): void {
    const t = this.i18n.t;
    const body = sections.map(section => this.renderSection(section)).join('');
    const generated = t('Generated {when} · LittleHeart personal log, not medical advice', {
      when: new Date().toLocaleString(this.i18n.locale()),
    });
    const html = `<!doctype html><html lang="${this.i18n.lang()}"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
      <style>${STYLES}</style></head><body>
      <h1>${escapeHtml(title)}</h1>
      <p class="meta">${escapeHtml(generated)}</p>
      ${body}
      <script>addEventListener('load', () => print());</script></body></html>`;

    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  private renderSection(section: PrintSection): string {
    const parts = [`<h2>${escapeHtml(section.heading)}</h2>`];

    if (section.lines?.length) {
      parts.push(`<ul>${section.lines.map(l => `<li>${escapeHtml(l)}</li>`).join('')}</ul>`);
    }
    if (section.headers && section.rows?.length) {
      const head = section.headers.map(h => `<th>${escapeHtml(h)}</th>`).join('');
      const rows = section.rows
        .map(row => `<tr>${row.map(cell => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`)
        .join('');
      parts.push(`<table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>`);
    }
    if (!section.lines?.length && !section.rows?.length) {
      parts.push(`<p class="empty">${escapeHtml(this.i18n.t('Nothing recorded.'))}</p>`);
    }
    return parts.join('');
  }
}
