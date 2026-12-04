import { Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from './auth/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    @if (isAuthPage()) {
      <router-outlet />
    } @else {
    <div class="app-shell">
      @if (sidebarOpen()) {
        <button
          class="sidebar-overlay"
          type="button"
          aria-label="Fermer le menu"
          (click)="closeSidebar()"
        ></button>
      }

      <aside class="sidebar" [class.sidebar-open]="sidebarOpen()">
        <div class="sidebar-brand">
          <div class="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9Zm8-1.7L8.2 8 12 10.2 15.8 8 12 5.8Zm-5 4.2v4.8l3.5 2V12L7 10Zm4.5 2v3.8l1.5.9 1.5-.9V12l-1.5-.9L11.5 12Z"/></svg>
          </div>
          <div>
            <strong>Gestion</strong>
            <span>Commerciale</span>
          </div>
          <button class="sidebar-close" type="button" aria-label="Fermer le menu" (click)="closeSidebar()">×</button>
        </div>

        <nav class="sidebar-nav" aria-label="Navigation principale">
          <span class="nav-section">Navigation</span>
          <a routerLink="/dashboard" routerLinkActive="active" (click)="closeSidebar()">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13h6V4H4v9Zm0 7h6v-5H4v5Zm8 0h8v-9h-8v9Zm0-16v5h8V4h-8Z"/></svg>
            <span>Dashboard</span>
          </a>
          <a routerLink="/clients" routerLinkActive="active" (click)="closeSidebar()">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm8 1c-2.67 0-8 1.34-8 4v3h16v-3c0-2.66-5.33-4-8-4ZM8 14c-2.83 0-6 1.17-6 3v3h6v-3c0-.85.35-1.63.98-2.31A8.7 8.7 0 0 0 8 14Z"/></svg>
            <span>Clients</span>
          </a>
          <a routerLink="/products" routerLinkActive="active" (click)="closeSidebar()">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 9 5-9 5-9-5 9-5Zm-7 8.2 6 3.3v7.1l-6-3.3v-7.1Zm8 10.4v-7.1l6-3.3v7.1l-6 3.3Z"/></svg>
            <span>Produits</span>
          </a>
          <a routerLink="/orders" routerLinkActive="active" (click)="closeSidebar()">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v2h3v16H4V5h3V3Zm2 2h6V3H9v2Zm-3 4v10h12V9H6Zm2 2h8v2H8v-2Zm0 4h5v2H8v-2Z"/></svg>
            <span>Commandes</span>
          </a>
        </nav>

        <div class="sidebar-footer">
          <div class="workspace-avatar" aria-hidden="true">GC</div>
          <div class="workspace-copy">
            <strong>{{ auth.user()?.firstName }} {{ auth.user()?.lastName }}</strong>
            <span>{{ auth.user()?.email }}</span>
          </div>
        </div>
      </aside>

      <div class="main-column">
        <header class="topbar">
          <button class="menu-button" type="button" aria-label="Ouvrir le menu" (click)="toggleSidebar()">
            <svg viewBox="0 0 24 24"><path d="M3 6h18v2H3V6Zm0 5h18v2H3v-2Zm0 5h18v2H3v-2Z"/></svg>
          </button>
          <div class="page-heading">
            <span class="breadcrumb">{{ breadcrumb() }}</span>
            <h1>{{ pageTitle() }}</h1>
          </div>
          <button class="secondary-button logout-button" type="button" (click)="logout()">
            Se déconnecter
          </button>
        </header>
        <main class="main-content">
          <router-outlet />
        </main>
      </div>
    </div>
    }
  `,
})
export class AppComponent {
  private router = inject(Router);
  readonly auth = inject(AuthService);
  readonly sidebarOpen = signal(false);
  readonly isAuthPage = signal(false);
  readonly pageTitle = signal('Tableau de bord');
  readonly breadcrumb = signal('Accueil');

  constructor() {
    this.updatePageMeta(this.router.url);
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => this.updatePageMeta(event.urlAfterRedirects));
  }

  toggleSidebar() {
    this.sidebarOpen.update((open) => !open);
  }

  closeSidebar() {
    this.sidebarOpen.set(false);
  }

  logout() {
    this.auth.logout();
  }

  private updatePageMeta(url: string) {
    const path = url.split(/[?#]/, 1)[0] ?? url;
    this.isAuthPage.set(path === '/login' || path === '/register');

    if (this.isAuthPage()) {
      return;
    }

    if (path.startsWith('/clients')) {
      this.pageTitle.set(url.includes('/new') ? 'Nouveau client' : url.includes('/edit') ? 'Modifier le client' : url.includes('/clients/') ? 'Détail du client' : 'Clients');
      this.breadcrumb.set('Gestion / Clients');
    } else if (path.startsWith('/products')) {
      this.pageTitle.set(url.includes('/new') ? 'Nouveau produit' : url.includes('/edit') ? 'Modifier le produit' : url.includes('/products/') ? 'Détail du produit' : 'Produits');
      this.breadcrumb.set('Gestion / Produits');
    } else if (path.startsWith('/orders')) {
      this.pageTitle.set(url.includes('/new') ? 'Nouvelle commande' : url.includes('/edit') ? 'Modifier la commande' : url.includes('/orders/') ? 'Détail de la commande' : 'Commandes');
      this.breadcrumb.set('Gestion / Commandes');
    } else {
      this.pageTitle.set('Tableau de bord');
      this.breadcrumb.set('Accueil');
    }
  }
}
