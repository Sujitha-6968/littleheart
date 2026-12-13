import { registerLocaleData } from '@angular/common';
import localeDe from '@angular/common/locales/de';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { I18n } from './i18n';

registerLocaleData(localeDe);

describe('I18n', () => {
  let i18n: I18n;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    i18n = TestBed.inject(I18n);
  });

  it('returns the English text itself when the language is English', () => {
    i18n.lang.set('en');
    expect(i18n.t('Dashboard')).toBe('Dashboard');
  });

  it('translates to German', () => {
    i18n.lang.set('de');
    expect(i18n.t('Dashboard')).toBe('Übersicht');
  });

  it('fills {placeholders} in both languages', () => {
    i18n.lang.set('en');
    expect(i18n.t('{n} min ago', { n: 5 })).toBe('5 min ago');
    i18n.lang.set('de');
    expect(i18n.t('{n} min ago', { n: 5 })).toBe('vor 5 min');
  });

  it('falls back to the English text when a translation is missing', () => {
    i18n.lang.set('de');
    expect(i18n.t('A sentence nobody translated')).toBe('A sentence nobody translated');
  });

  it('formats numbers with the language’s separators', () => {
    i18n.lang.set('en');
    expect(i18n.num(1234.5, '1.1-1')).toBe('1,234.5');
    i18n.lang.set('de');
    expect(i18n.num(1234.5, '1.1-1')).toBe('1.234,5');
  });
});
