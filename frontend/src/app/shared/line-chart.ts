import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18n } from '../core/i18n';
import { SeriesPoint } from '../core/models';
import { TPipe } from './i18n-pipes';

const W = 640;
const H = 260;
const PAD = { left: 46, right: 16, top: 16, bottom: 32 };

/**
 * Dependency-free SVG line chart. All geometry lives in one computed() that
 * re-runs only when the points input changes.
 */
@Component({
  selector: 'lh-line-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TPipe],
  template: `
    @if (geo(); as g) {
      <svg [attr.viewBox]="'0 0 ' + W + ' ' + H" role="img" [attr.aria-label]="label()">
        @for (t of g.ticks; track t.y) {
          <line class="grid" [attr.x1]="left" [attr.x2]="W - 16" [attr.y1]="t.y" [attr.y2]="t.y" />
          <text class="axis" [attr.x]="left - 8" [attr.y]="t.y + 4" text-anchor="end">{{ t.label }}</text>
        }
        <path class="area" [attr.d]="g.area" />
        <path class="line" [attr.d]="g.line" />
        @for (d of g.dots; track $index) {
          <circle class="dot" [attr.cx]="d.cx" [attr.cy]="d.cy" r="4">
            <title>{{ d.y }} {{ unit() }}</title>
          </circle>
        }
        <text class="axis" [attr.x]="left" [attr.y]="H - 8">{{ g.from }}</text>
        <text class="axis" [attr.x]="W - 16" [attr.y]="H - 8" text-anchor="end">{{ g.to }}</text>
      </svg>
    } @else {
      <p class="muted empty-chart">{{ 'Add at least two readings to see a trend.' | t }}</p>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    svg {
      width: 100%;
      height: auto;
      overflow: visible;
    }
    .grid {
      stroke: var(--line);
      stroke-width: 1;
    }
    .axis {
      fill: var(--muted);
      font-size: 11px;
    }
    .line {
      fill: none;
      stroke: var(--primary);
      stroke-width: 2.5;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .area {
      fill: color-mix(in srgb, var(--primary) 14%, transparent);
      stroke: none;
    }
    .dot {
      fill: var(--surface);
      stroke: var(--primary);
      stroke-width: 2;
    }
    .empty-chart {
      padding: 24px 0;
      text-align: center;
    }
  `,
})
export class LineChart {
  readonly points = input.required<SeriesPoint[]>();
  readonly unit = input('');
  readonly label = input('Trend chart');
  private readonly i18n = inject(I18n);

  protected readonly W = W;
  protected readonly H = H;
  protected readonly left = PAD.left;

  protected readonly geo = computed(() => {
    const pts = [...this.points()].sort((a, b) => a.x - b.x);
    if (pts.length < 2) return null;

    const xs = pts.map(p => p.x);
    const ys = pts.map(p => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    let minY = Math.min(...ys);
    let maxY = Math.max(...ys);
    const span = maxY - minY || 1;
    minY -= span * 0.15;
    maxY += span * 0.15;

    const base = H - PAD.bottom;
    const sx = (x: number): number => PAD.left + ((x - minX) / (maxX - minX || 1)) * (W - PAD.left - PAD.right);
    const sy = (y: number): number => base - ((y - minY) / (maxY - minY)) * (base - PAD.top);

    const dots = pts.map(p => ({ cx: sx(p.x), cy: sy(p.y), x: p.x, y: p.y }));
    const line = dots.map((d, i) => `${i ? 'L' : 'M'}${d.cx.toFixed(1)},${d.cy.toFixed(1)}`).join(' ');
    const area = `${line} L${dots[dots.length - 1].cx.toFixed(1)},${base} L${dots[0].cx.toFixed(1)},${base} Z`;
    const ticks = [0, 1, 2, 3].map(i => {
      const value = minY + ((maxY - minY) * i) / 3;
      return { y: sy(value), label: this.i18n.num(value, '1.0-1') };
    });

    return { dots, line, area, ticks, from: this.i18n.date(minX, 'd MMM'), to: this.i18n.date(maxX, 'd MMM') };
  });
}
