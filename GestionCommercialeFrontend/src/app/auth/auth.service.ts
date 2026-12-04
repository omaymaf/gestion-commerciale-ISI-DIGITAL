import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { API_URL } from '../utils';
import { AuthResponse, LoginRequest, RegisterRequest } from './auth.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly session = signal<AuthResponse | null>(null);
  private expiryTimer: ReturnType<typeof setTimeout> | null = null;

  readonly user = computed(() => this.session()?.user ?? null);
  readonly isAuthenticated = computed(() => {
    const current = this.session();
    return !!current && Date.parse(current.expiresAtUtc) > Date.now();
  });

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.createSession(
      this.http.post<AuthResponse>(`${API_URL}/auth/login`, request),
    );
  }

  register(request: RegisterRequest): Observable<AuthResponse> {
    return this.createSession(
      this.http.post<AuthResponse>(`${API_URL}/auth/register`, request),
    );
  }

  signInWithGoogle(credential: string): Observable<AuthResponse> {
    return this.createSession(
      this.http.post<AuthResponse>(`${API_URL}/auth/google`, { credential }),
    );
  }

  accessToken(): string | null {
    const current = this.session();
    if (!current || Date.parse(current.expiresAtUtc) <= Date.now()) {
      return null;
    }

    return current.accessToken;
  }

  clearSession(): void {
    if (this.expiryTimer !== null) {
      clearTimeout(this.expiryTimer);
      this.expiryTimer = null;
    }
    this.session.set(null);
  }

  logout(): void {
    this.clearSession();
    void this.router.navigateByUrl('/login');
  }

  private createSession(request: Observable<AuthResponse>): Observable<AuthResponse> {
    return request.pipe(tap((response) => this.startSession(response)));
  }

  private startSession(response: AuthResponse): void {
    this.clearSession();
    this.session.set(response);

    const remaining = Date.parse(response.expiresAtUtc) - Date.now();
    this.expiryTimer = setTimeout(
      () => this.clearSession(),
      Math.max(remaining, 0),
    );
  }
}
