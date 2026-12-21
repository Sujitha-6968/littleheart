import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ReminderScheduler } from '../core/reminder-scheduler';
import { TPipe } from './i18n-pipes';

/** Small banner that asks for notification permission and explains the fallback. */
@Component({
  selector: 'lh-reminder-permission',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TPipe],
  template: `
    @switch (scheduler.permission()) {
      @case ('default') {
        <div class="notice">
          <div>
            <strong>{{ 'Get reminders' | t }}</strong>
            <span class="muted">{{ 'Allow notifications so LittleHeart can alert you while it is open.' | t }}</span>
          </div>
          <button class="btn btn--primary" type="button" (click)="scheduler.requestPermission()">{{ 'Enable' | t }}</button>
        </div>
      }
      @case ('denied') {
        <div class="notice notice--warn">
          <div>
            <strong>{{ 'Browser notifications are blocked' | t }}</strong>
            <span class="muted">{{ 'Reminders still appear inside the app while it is open.' | t }}</span>
          </div>
        </div>
      }
      @case ('unsupported') {
        <div class="notice notice--warn">
          <div>
            <strong>{{ 'Notifications are not supported here' | t }}</strong>
            <span class="muted">{{ 'Reminders appear inside the app while it is open.' | t }}</span>
          </div>
        </div>
      }
    }
  `,
})
export class ReminderPermission {
  protected readonly scheduler = inject(ReminderScheduler);
}
