import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type Tone = 'default' | 'good' | 'warn' | 'alert';

@Component({
  selector: 'lh-stat',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': '"stat stat--" + tone()' },
  template: `
    <span class="stat__label">{{ label() }}</span>
    <strong class="stat__value">{{ value() }}</strong>
    @if (hint()) {
      <span class="stat__hint">{{ hint() }}</span>
    }
  `,
})
export class StatCard {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly hint = input('');
  readonly tone = input<Tone>('default');
}
