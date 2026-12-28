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
  templateUrl: './reports.html',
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
