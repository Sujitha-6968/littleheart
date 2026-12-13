import { Injectable, computed, effect } from '@angular/core';
import { formatDate, formatNumber } from '@angular/common';
import { persistedSignal } from './persist';
import { DE } from './translations';

export type Lang = 'en' | 'de';
export type Params = Record<string, string | number>;
export type Translate = (key: string, params?: Params) => string;

const detect = (): Lang =>
  typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('de') ? 'de' : 'en';

/**
 * Runtime i18n built on one signal. The English text *is* the key, so templates
 * stay readable (`{{ 'Appointments' | t }}`) and English needs no dictionary.
 * German lives in translations.ts; a missing entry falls back to English.
 *
 * Every read of `lang()` is tracked, so switching language re-renders exactly
 * the views that show translated text, with no reload and no per-locale build.
 */
@Injectable({ providedIn: 'root' })
export class I18n {
  /** Persisted; defaults to the browser language. */
  readonly lang = persistedSignal<Lang>('lang', detect());

  /** BCP 47 tag for Intl APIs (24 h clock and day-month order in both). */
  readonly locale = computed(() => (this.lang() === 'de' ? 'de-DE' : 'en-GB'));

  constructor() {
    effect(() => {
      document.documentElement.lang = this.lang() === 'de' ? 'de' : 'en';
    });
  }

  /** Arrow property so it can be passed around as a plain function. */
  readonly t: Translate = (key, params) => {
    const text = this.lang() === 'de' ? (DE[key] ?? key) : key;
    return params ? text.replace(/\{(\w+)\}/g, (_, name: string) => String(params[name] ?? `{${name}}`)) : text;
  };

  /** Angular date format patterns, localised (`'EEE d MMM'`, `'HH:mm'`, …). */
  date(value: string | number | Date, format: string): string {
    return formatDate(value, format, this.lang() === 'de' ? 'de' : 'en');
  }

  /** Locale-aware numbers: 4.84 in English, 4,84 in German. */
  num(value: number, digits = '1.0-2'): string {
    return formatNumber(value, this.lang() === 'de' ? 'de' : 'en', digits);
  }
}
