import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { formModel } from '../../core/form-model';
import { I18n } from '../../core/i18n';
import { Report, ReportKind } from '../../core/models';
import { ReportStore } from '../../core/stores/report-store';
import { toDateInput } from '../../core/time';
import { PageHeader } from '../../shared/page-header';
import { LhDatePipe, TPipe } from '../../shared/i18n-pipes';

type Draft = Pick<Report, 'title' | 'kind' | 'date' | 'summary'>;

const MAX_BYTES = 1_000_000;

const readAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

@Component({
  selector: 'lh-reports',
  imports: [FormsModule, LhDatePipe, PageHeader, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <lh-page-header [title]="'Reports' | t" [subtitle]="'Echo results, blood work, discharge letters – all in one place' | t">
      <button class="btn btn--primary" type="button" (click)="showForm.set(!showForm())">
        {{ (showForm() ? 'Close' : '+ Add report') | t }}
      </button>
    </lh-page-header>

    @if (showForm()) {
      <form ngNoForm class="card form" (submit)="save($event)">
        <label class="field">{{ 'Title' | t }}
          <input [(ngModel)]="form.f.title" [placeholder]="'Echocardiogram, March' | t" required />
        </label>
        <label class="field">{{ 'Type' | t }}
          <select [(ngModel)]="form.f.kind">
            @for (k of kinds; track k) {
              <option [value]="k">{{ k | t }}</option>
            }
          </select>
        </label>
        <label class="field">{{ 'Date' | t }}
          <input type="date" [(ngModel)]="form.f.date" />
        </label>
        <label class="field">{{ 'File (PDF or image, up to 1 MB)' | t }}
          <input type="file" accept=".pdf,image/*" (change)="onFile($event)" />
        </label>
        <label class="field field--wide">{{ 'Summary' | t }}
          <textarea [(ngModel)]="form.f.summary" [placeholder]="'Key findings in your own words' | t"></textarea>
        </label>
        @if (error()) {
          <p class="field--wide chip chip--warn">{{ error() }}</p>
        }
        <button class="btn btn--primary" type="submit" [disabled]="!form.value().title.trim()">{{ 'Save report' | t }}</button>
      </form>
    }

    <ul class="list">
      @for (r of store.all(); track r.id) {
        <li class="list__item">
          <span class="ico" aria-hidden="true">📄</span>
          <div class="list__main">
            <strong>{{ r.title }}</strong>
            <span class="muted">{{ r.summary }}</span>
          </div>
          <span class="chip chip--primary">{{ r.kind | t }}</span>
          <time class="muted">{{ r.date | lhDate: 'd MMM y' }}</time>
          @if (r.dataUrl) {
            <button class="btn" type="button" (click)="download(r)">{{ 'Download' | t }}</button>
          } @else if (r.fileName) {
            <span class="chip chip--warn" [title]="'Too large to store in the browser' | t">{{ r.fileName }} ({{ 'not stored' | t }})</span>
          }
          <button class="btn btn--ghost" type="button" (click)="store.remove(r.id)" [attr.aria-label]="'Delete report' | t">✕</button>
        </li>
      } @empty {
        <li class="empty">{{ 'No reports yet.' | t }}</li>
      }
    </ul>

    <p class="disclaimer">
      {{ 'Files are stored in your account (up to 1 MB each). Larger files would go to cloud blob storage instead.' | t }}
    </p>
  `,
})
export class Reports {
  protected readonly store = inject(ReportStore);
  private readonly i18n = inject(I18n);

  protected readonly kinds: ReportKind[] = ['echo', 'bloodwork', 'discharge', 'imaging', 'other'];
  protected readonly showForm = signal(false);
  protected readonly error = signal('');

  private readonly fileName = signal('');
  private readonly dataUrl = signal('');

  protected readonly form = formModel<Draft>(() => ({
    title: '',
    kind: 'echo',
    date: toDateInput(),
    summary: '',
  }));

  protected readonly canSave = computed(() => !!this.form.value().title.trim());

  protected async onFile(event: Event): Promise<void> {
    const file = (event.target as HTMLInputElement).files?.[0];
    this.error.set('');
    this.fileName.set('');
    this.dataUrl.set('');
    if (!file) return;

    this.fileName.set(file.name);
    if (file.size > MAX_BYTES) {
      this.error.set(this.i18n.t('This file is over 1 MB, so only the entry will be saved, not the file.'));
      return;
    }
    this.dataUrl.set(await readAsDataUrl(file));
  }

  protected save(event: Event): void {
    event.preventDefault();
    if (!this.canSave()) return;
    this.store.add({
      ...this.form.value(),
      title: this.form.value().title.trim(),
      fileName: this.fileName(),
      dataUrl: this.dataUrl(),
    });
    this.form.reset();
    this.fileName.set('');
    this.dataUrl.set('');
    this.showForm.set(false);
  }

  protected download(report: Report): void {
    // Programmatic click: Angular's URL sanitizer would block a data: URL in [href].
    const link = document.createElement('a');
    link.href = report.dataUrl;
    link.download = report.fileName || report.title;
    link.click();
  }
}
