import { Component, PLATFORM_ID, inject, LOCALE_ID, signal, ChangeDetectionStrategy } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { Mailer } from '../../services/mailer';
import { CAPTCHA_KEY } from '../../constant';
import { contact } from '../../constant/profile';

declare const grecaptcha: any;

/** `contact.location` es 'Buenos Aires, Argentina'; acá va abreviado ('Buenos Aires, AR'). */
const LOCATION_SHORT = contact.location.replace('Argentina', 'AR');

@Component({
  selector: 'app-contact-me',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIcon,
    MatSnackBarModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './contact-me.html',
  styleUrl: './contact-me.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ContactMe {
  readonly locale = inject(LOCALE_ID);
  readonly ownerEmail = contact.email;

  private fb: FormBuilder = inject(FormBuilder);

  form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    message: ['', [Validators.required, Validators.minLength(10)]],
  });

  linkedInUrl = contact.linkedin;
  githubUrl = contact.github;

  metaFacts: Record<string, { icon: string; text: string }[]> = {
    'es-AR': [
      { icon: 'location_on', text: `${LOCATION_SHORT} (${contact.timezone})` },
      { icon: 'schedule', text: `Respuesta habitual: ${contact.responseTime}` },
      { icon: 'work', text: 'Disponibilidad: Part/Full‑time' },
    ],
    'en-US': [
      { icon: 'location_on', text: `${LOCATION_SHORT} (${contact.timezone})` },
      { icon: 'schedule', text: `Typical response: ${contact.responseTime}` },
      { icon: 'work', text: 'Availability: Part/Full‑time' },
    ]
  };

  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private mailer = inject(Mailer);
  private snackBar = inject(MatSnackBar);

  sending = signal(false);
  private readonly recaptchaSiteKey = CAPTCHA_KEY;

  hasError(ctrl: 'name' | 'email' | 'message', err: string) {
    const c = this.form.get(ctrl);
    return !!c && c.touched && c.hasError(err);
  }

  private loadRecaptcha(): Promise<void> {
    if (!this.isBrowser) return Promise.resolve();
    if (typeof (window as any).grecaptcha !== 'undefined') return Promise.resolve();

    return new Promise((resolve, reject) => {
      const scriptId = 'recaptcha-v3';
      if (document.getElementById(scriptId)) return resolve();

      const s = document.createElement('script');
      s.id = scriptId;
      s.src = `https://www.google.com/recaptcha/api.js?render=${this.recaptchaSiteKey}`;
      s.async = true;
      s.defer = true;
      s.onload = () => resolve();
      s.onerror = (e) => reject(e);
      document.head.appendChild(s);
    });
  }

  async onSubmit() {
    if (this.form.invalid || this.sending()) {
      this.form.markAllAsTouched();
      return;
    }
    this.sending.set(true);

    try {
      let recaptchaToken = '';
      if (this.isBrowser) {
        await this.loadRecaptcha();
        recaptchaToken = await new Promise((resolve, reject) => {
          grecaptcha.ready(() => {
            grecaptcha.execute(this.recaptchaSiteKey, { action: 'submit' })
              .then((token: string) => resolve(token))
              .catch((error: Error) => reject(error));
          });
        });
      }

      const { name, email, message } = this.form.value as { name: string; email: string; message: string };
      await this.mailer.sendContact({ name, email, message, recaptchaToken, locale: this.locale as string });
      this.openSnack(this.locale === 'en-US'
        ? 'Message sent! I will get back to you soon.'
        : '¡Mensaje enviado! Te responderé pronto.');
      this.form.reset();
    } catch (e) {
      this.openSnack(this.locale === 'en-US'
        ? 'There was an error. Please try again later.'
        : 'Ocurrió un error. Intentá más tarde.');
      console.error(e);
    } finally {
      this.sending.set(false);
    }
  }

  // Helper para mostrar snackbars
  private openSnack(message: string) {
    this.snackBar.open(message, undefined, {
      duration: 5000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
    });
  }
}
