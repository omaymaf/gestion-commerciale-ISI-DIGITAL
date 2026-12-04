import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { ClientService } from '../../services/clientService';
import { Client } from '../../models';
import { extractError } from '../../utils';

@Component({
  selector: 'app-client-list',
  standalone: true,
  imports: [RouterLink, DatePipe],
  template: `
    <section class="page-header">
      <div>
        <h2>Gestion des clients</h2>
        <p>Consultez, ajoutez et gérez les clients de votre entreprise.</p>
      </div>
      <a class="primary-button" routerLink="/clients/new">
        <span aria-hidden="true">+</span> Nouveau client
      </a>
    </section>

    @if (message()) {
      <div class="alert-success">{{ message() }}</div>
    }
    @if (error()) {
      <div class="alert-error">{{ error() }}</div>
    }

    <div class="toolbar">
      <div class="search-box">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M10 4a6 6 0 1 0 3.75 10.69L19.7 21l1.3-1.3-5.69-5.95A6 6 0 0 0 10 4Zm0 2a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z"
          />
        </svg>
        <input
          type="search"
          [value]="search()"
          (input)="search.set(searchInput($event))"
          placeholder="Rechercher un client..."
          aria-label="Rechercher un client"
        />
      </div>
      @if (search()) {
        <button class="secondary-button" type="button" (click)="resetFilters()">
          Réinitialiser
        </button>
      }
      <span class="result-count">{{ filteredClients().length }} résultat(s)</span>
    </div>

    @if (loading()) {
      <div class="card state-box">
        <div>
          <div class="spinner"></div>
          <strong>Chargement des clients</strong>
        </div>
      </div>
    } @else if (filteredClients().length === 0) {
      <div class="card state-box">
        <div>
          <strong>{{
            search() || dateFrom() || dateTo() ? 'Aucun résultat' : 'Aucun client enregistré'
          }}</strong>
          <p>
            {{
              search() || dateFrom() || dateTo()
                ? 'Modifiez vos critères de recherche.'
                : 'Ajoutez votre premier client pour démarrer.'
            }}
          </p>
        </div>
      </div>
    } @else {
      <div class="card table-card">
        <table class="data-table">
          <thead>
            <tr>
              <th>Nom</th>
              <th>Prénom / raison sociale</th>
              <th>Email</th>
              <th>Téléphone</th>
              <th>Adresse</th>
              <th>Créé le</th>
              <th aria-label="Actions"></th>
            </tr>
          </thead>
          <tbody>
            @for (client of filteredClients(); track client.id) {
              <tr>
                <td>
                  <strong>{{ client.lastName }}</strong>
                </td>
                <td>{{ client.firstNameOrCompany }}</td>
                <td>{{ client.email }}</td>
                <td>{{ client.phone || '—' }}</td>
                <td>{{ client.address || '—' }}</td>
                <td>{{ client.createdAt | date: 'dd/MM/yyyy' }}</td>
                <td>
                  <div class="table-actions">
                    <a
                      class="icon-button"
                      [routerLink]="['/clients', client.id]"
                      title="Voir le détail"
                      aria-label="Voir le détail"
                    >
                      <svg viewBox="0 0 24 24">
                        <path
                          d="M12 5c-5.5 0-9.5 4.5-9.5 7S6.5 19 12 19s9.5-4.5 9.5-7S17.5 5 12 5Zm0 11c-3.3 0-6.2-2.4-7.5-4 1.3-1.6 4.2-4 7.5-4s6.2 2.4 7.5 4c-1.3 1.6-4.2 4-7.5 4Zm0-7a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"
                        />
                      </svg>
                    </a>
                    <a
                      class="icon-button"
                      [routerLink]="['/clients', client.id, 'edit']"
                      title="Modifier"
                      aria-label="Modifier"
                    >
                      <svg viewBox="0 0 24 24">
                        <path
                          d="m3 17.25 14.06-14.06 3.75 3.75L6.75 21H3v-3.75ZM15.64 5.61l2.75 2.75 1.42-1.42-2.75-2.75-1.42 1.42Z"
                        />
                      </svg>
                    </a>
                    <button
                      class="icon-button danger"
                      type="button"
                      (click)="remove(client)"
                      title="Supprimer"
                      aria-label="Supprimer"
                    >
                      <svg viewBox="0 0 24 24">
                        <path
                          d="M7 21a2 2 0 0 1-2-2V7h14v12a2 2 0 0 1-2 2H7Zm3-3h2v-8h-2v8Zm4 0h2v-8h-2v8ZM9 3V1h6v2h5v2H4V3h5Z"
                        />
                      </svg>
                    </button>
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
})
export class ClientListComponent implements OnInit {
  private service = inject(ClientService);
  readonly clients = signal<Client[]>([]);
  readonly loading = signal(true);
  readonly message = signal('');
  readonly error = signal('');
  readonly search = signal('');
  readonly dateFrom = signal('');
  readonly dateTo = signal('');

  ngOnInit() {
    const navigationMessage = history.state?.message as string | undefined;
    if (navigationMessage) this.message.set(navigationMessage);
    this.load();
  }

  load() {
    this.loading.set(true);
    this.service.getAll().subscribe({
      next: (data) => {
        this.clients.set(data);
        this.error.set('');
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(extractError(e));
        this.loading.set(false);
      },
    });
  }

  searchInput(event: Event) {
    return (event.target as HTMLInputElement).value;
  }
  dateInput(event: Event) {
    return (event.target as HTMLInputElement).value;
  }
  resetFilters() {
    this.search.set('');
    this.dateFrom.set('');
    this.dateTo.set('');
  }

  filteredClients() {
    const term = this.search().trim().toLowerCase();
    return this.clients().filter((client) => {
      const matchesSearch =
        !term ||
        `${client.lastName} ${client.firstNameOrCompany} ${client.email} ${client.phone ?? ''}`
          .toLowerCase()
          .includes(term);
      const created = new Date(client.createdAt);
      const createdTime = created.getTime();
      const matchesFrom =
        !this.dateFrom() || createdTime >= new Date(`${this.dateFrom()}T00:00:00`).getTime();
      const matchesTo =
        !this.dateTo() || createdTime <= new Date(`${this.dateTo()}T23:59:59`).getTime();
      return matchesSearch && matchesFrom && matchesTo;
    });
  }

  remove(client: Client) {
    if (!confirm('Supprimer ce client ?')) return;
    this.service.delete(client.id).subscribe({
      next: () => {
        this.message.set('Client supprimé avec succès.');
        this.error.set('');
        this.load();
      },
      error: (e) => {
        this.error.set(extractError(e));
        this.message.set('');
      },
    });
  }
}
