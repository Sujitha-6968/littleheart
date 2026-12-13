import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18n, Params } from '../core/i18n';

/*
 * The pipes are deliberately impure: they read the language signal, and an
 * impure pipe re-runs whenever its view is refreshed. Because the signal read
 * happens inside template execution, a language change marks every view that
 * uses them for refresh, even in OnPush components and without zone.js.
 */

/** `{{ 'Appointments' | t }}`, `{{ 'in {n} min' | t: { n: 5 } }}` */
@Pipe({ name: 't', pure: false })
export class TPipe implements PipeTransform {
  private readonly i18n = inject(I18n);

  transform(key: string, params?: Params): string {
    return this.i18n.t(key, params);
  }
}

/** Drop-in replacement for Angular's DatePipe that follows the active language. */
@Pipe({ name: 'lhDate', pure: false })
export class LhDatePipe implements PipeTransform {
  private readonly i18n = inject(I18n);

  transform(value: string | number | Date | null | undefined, format = 'medium'): string {
    return value == null || value === '' ? '' : this.i18n.date(value, format);
  }
}

/** `{{ 4.84 | lhNumber }}` → "4.84" or "4,84". */
@Pipe({ name: 'lhNumber', pure: false })
export class LhNumberPipe implements PipeTransform {
  private readonly i18n = inject(I18n);

  transform(value: number | null | undefined, digits = '1.0-2'): string {
    return value == null ? '' : this.i18n.num(value, digits);
  }
}
