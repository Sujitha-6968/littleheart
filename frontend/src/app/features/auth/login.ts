import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Auth } from '../../core/auth';
import { formModel } from '../../core/form-model';
import { I18n } from '../../core/i18n';
import { TPipe } from '../../shared/i18n-pipes';

type Mode = 'login' | 'register';

@Component({
  selector: 'lh-login',
  imports: [FormsModule, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  protected readonly i18n = inject(I18n);

  protected readonly mode = signal<Mode>('login');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly form = formModel(() => ({ displayName: '', email: '', password: '' }));

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();
    const { displayName, email, password } = this.form.value();
    const t = this.i18n.t;
    this.error.set('');

    if (!email.trim() || !password) {
      this.error.set(t('Enter your email and password.'));
      return;
    }
    if (this.mode() === 'register' && password.length < 8) {
      this.error.set(t('Password must be at least 8 characters.'));
      return;
    }

    this.busy.set(true);
    try {
      if (this.mode() === 'login') await this.auth.login(email.trim(), password);
      else await this.auth.register(email.trim(), password, displayName.trim() || email.trim());
      this.form.reset();
      await this.router.navigateByUrl('/dashboard');
    } catch (error) {
      this.error.set(this.auth.describe(error));
    } finally {
      this.busy.set(false);
    }
  }
}
