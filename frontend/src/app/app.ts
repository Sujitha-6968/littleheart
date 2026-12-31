import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SyncQueue } from './core/api';
import { Auth } from './core/auth';
import { I18n } from './core/i18n';
import { ReminderScheduler } from './core/reminder-scheduler';
import { TPipe } from './shared/i18n-pipes';

interface NavItem {
  path: string;
  label: string;
  icon: string;
}

@Component({
  selector: 'lh-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  // Injecting the scheduler here starts it for the whole app lifetime.
  protected readonly scheduler = inject(ReminderScheduler);
  protected readonly i18n = inject(I18n);
  protected readonly auth = inject(Auth);
  protected readonly sync = inject(SyncQueue);

  protected readonly nav: NavItem[] = [
    { path: 'dashboard', label: 'Dashboard', icon: '🏠' },
    { path: 'appointments', label: 'Appointments', icon: '🗓️' },
    { path: 'feeding', label: 'Pump & feeding', icon: '🍼' },
    { path: 'medication', label: 'Medication', icon: '💊' },
    { path: 'questions', label: 'Questions', icon: '❓' },
    { path: 'growth', label: 'Growth & vitals', icon: '📈' },
    { path: 'episodes', label: 'Symptom log', icon: '📝' },
    { path: 'reports', label: 'Reports', icon: '📄' },
    { path: 'care-team', label: 'Care team', icon: '🩺' },
    { path: 'milestones', label: 'Milestones', icon: '🌱' },
    { path: 'settings', label: 'Settings', icon: '⚙️' },
  ];
}
