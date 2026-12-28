import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { API_URL, SyncQueue } from '../../core/api';
import { Auth } from '../../core/auth';
import { DemoData } from '../../core/demo-data';
import { I18n } from '../../core/i18n';
import { BabyStore } from '../../core/stores/baby-store';
import { toDateInput } from '../../core/time';
import { PageHeader } from '../../shared/page-header';
import { ReminderPermission } from '../../shared/reminder-permission';
import { TPipe } from '../../shared/i18n-pipes';

@Component({
  selector: 'lh-settings',
  imports: [FormsModule, PageHeader, ReminderPermission, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './settings.html',
})
export class Settings {
  protected readonly baby = inject(BabyStore);
  protected readonly demo = inject(DemoData);
  protected readonly i18n = inject(I18n);
  protected readonly auth = inject(Auth);
  private readonly http = inject(HttpClient);
  private readonly sync = inject(SyncQueue);
  protected readonly message = signal('');

  protected async exportData(): Promise<void> {
    try {
      const data = await this.sync.run(() => firstValueFrom(this.http.get(`${API_URL}/account/export`)));
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `littleheart-backup-${toDateInput()}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      this.message.set(this.i18n.t('Could not reach the server. Is the API running?'));
    }
  }

  protected async reset(): Promise<void> {
    if (!confirm(this.i18n.t('Delete all LittleHeart data in your account? This cannot be undone.'))) return;
    try {
      // Goes through the queue, so any unsaved change is sent before the delete.
      await this.sync.run(() => firstValueFrom(this.http.delete(`${API_URL}/account/data`)));
      location.reload();
    } catch {
      this.message.set(this.i18n.t('Could not reach the server. Is the API running?'));
    }
  }

  protected async deleteAccount(): Promise<void> {
    if (!confirm(this.i18n.t('Delete your account and all its data? This cannot be undone.'))) return;
    try {
      await this.sync.run(() => firstValueFrom(this.http.delete(`${API_URL}/account`)));
      this.auth.logout();
    } catch {
      this.message.set(this.i18n.t('Could not reach the server. Is the API running?'));
    }
  }
}
