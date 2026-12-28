import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ReminderScheduler } from '../core/reminder-scheduler';
import { TPipe } from './i18n-pipes';

/** Small banner that asks for notification permission and explains the fallback. */
@Component({
  selector: 'lh-reminder-permission',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TPipe],
  templateUrl: './reminder-permission.html',
})
export class ReminderPermission {
  protected readonly scheduler = inject(ReminderScheduler);
}
