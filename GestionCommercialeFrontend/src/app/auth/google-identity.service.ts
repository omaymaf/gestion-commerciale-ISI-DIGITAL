import { Injectable } from '@angular/core';

interface GoogleCredentialResponse {
  credential: string;
}

interface GoogleButtonOptions {
  theme: 'outline';
  size: 'large';
  shape: 'rectangular';
  text: 'continue_with' | 'signup_with';
  width: number;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize(options: {
            client_id: string;
            callback: (response: GoogleCredentialResponse) => void;
          }): void;
          renderButton(element: HTMLElement, options: GoogleButtonOptions): void;
        };
      };
    };
  }
}

@Injectable({ providedIn: 'root' })
export class GoogleIdentityService {
  private static scriptPromise: Promise<void> | null = null;

  async renderButton(
    element: HTMLElement,
    clientId: string,
    text: GoogleButtonOptions['text'],
    onCredential: (credential: string) => void,
  ): Promise<void> {
    await this.loadScript();

    const googleIdentity = window.google?.accounts.id;
    if (!googleIdentity) {
      throw new Error('Le service Google Identity Services est indisponible.');
    }

    googleIdentity.initialize({
      client_id: clientId,
      callback: (response) => onCredential(response.credential),
    });
    googleIdentity.renderButton(element, {
      theme: 'outline',
      size: 'large',
      shape: 'rectangular',
      text,
      width: Math.min(Math.floor(element.clientWidth), 400),
    });
  }

  private loadScript(): Promise<void> {
    if (window.google?.accounts.id) {
      return Promise.resolve();
    }

    if (!GoogleIdentityService.scriptPromise) {
      GoogleIdentityService.scriptPromise = new Promise<void>((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('Impossible de charger Google Identity Services.'));
        document.head.appendChild(script);
      }).catch((error: unknown) => {
        GoogleIdentityService.scriptPromise = null;
        throw error;
      });
    }

    return GoogleIdentityService.scriptPromise;
  }
}
