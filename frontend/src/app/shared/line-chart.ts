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
  templateUrl: './line-chart.html',
  styleUrl: './line-chart.scss',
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
