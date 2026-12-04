import { AfterViewInit, Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { GoogleIdentityService } from './google-identity.service';

@Component({
  selector: 'app-google-sign-in-button',
  standalone: true,
  template: `
    @if (clientId) {
      <div #buttonHost class="google-button-host"></div>
    } @else {
      <p class="google-not-configured">
        La connexion Google sera disponible après la configuration des identifiants Google Cloud.
      </p>
    }
  `,
  styles: [`
    .google-button-host { display: flex; justify-content: center; min-height: 40px; }
    .google-not-configured { margin: 0; color: #718096; font-size: 12px; text-align: center; }
  `],
})
export class GoogleSignInButtonComponent implements AfterViewInit {
  @Input() clientId = '';
  @Input() buttonText: 'continue_with' | 'signup_with' = 'continue_with';
  @Output() credential = new EventEmitter<string>();
  @Output() failure = new EventEmitter<string>();
  @ViewChild('buttonHost') private buttonHost?: ElementRef<HTMLDivElement>;

  constructor(private readonly googleIdentity: GoogleIdentityService) {}

  ngAfterViewInit(): void {
    if (!this.clientId || !this.buttonHost) {
      return;
    }

    void this.googleIdentity
      .renderButton(
        this.buttonHost.nativeElement,
        this.clientId,
        this.buttonText,
        (credential) => this.credential.emit(credential),
      )
      .catch(() => this.failure.emit('La connexion Google est temporairement indisponible.'));
  }
}
