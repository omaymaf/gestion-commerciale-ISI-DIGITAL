import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe, DecimalPipe } from '@angular/common';
import { OrderService } from '../../services/orderService';
import { Order } from '../../models';
import { STATUS_LABELS, extractError } from '../../utils';

@Component({
  selector: 'app-order-list',
  standalone: true,
  imports: [RouterLink, DatePipe, DecimalPipe],
  template: `
    <section class="page-header">
      <div>
        <h2>Gestion des commandes</h2>
        <p>Suivez les commandes, leur statut et leur montant.</p>
      </div>
      <a class="primary-button" routerLink="/orders/new"
        ><span aria-hidden="true">+</span> Nouvelle commande</a
      >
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
          placeholder="Rechercher une commande..."
          aria-label="Rechercher une commande"
        />
      </div>
      <select
        class="form-select"
        style="width:auto;min-width:180px"
        [value]="statusFilter()"
        (change)="statusFilter.set(statusSelect($event))"
        aria-label="Filtrer par statut"
      >
        <option value="">Tous les statuts</option>
        <option value="Draft">Brouillon</option>
        <option value="Validated">Validée</option>
        <option value="Cancelled">Annulée</option>
      </select>
      @if (search() || statusFilter() || dateFrom() || dateTo()) {
        <button class="secondary-button" type="button" (click)="resetFilters()">
          Réinitialiser
        </button>
      }
      <span class="result-count">{{ filteredOrders().length }} résultat(s)</span>
    </div>
    @if (loading()) {
      <div class="card state-box">
        <div>
          <div class="spinner"></div>
          <strong>Chargement des commandes</strong>
        </div>
      </div>
    } @else if (filteredOrders().length === 0) {
      <div class="card state-box">
        <div>
          <strong>{{
            search() || statusFilter() || dateFrom() || dateTo()
              ? 'Aucun résultat'
              : 'Aucune commande enregistrée'
          }}</strong>
          <p>
            {{
              search() || statusFilter() || dateFrom() || dateTo()
                ? 'Modifiez vos critères de recherche.'
                : 'Créez votre première commande.'
            }}
          </p>
        </div>
      </div>
    } @else {
      <div class="card table-card">
        <table class="data-table">
          <thead>
            <tr>
              <th>N° commande</th>
              <th>Client</th>
              <th>Date</th>
              <th>Statut</th>
              <th>Total HT</th>
              <th>Total TTC</th>
              <th aria-label="Actions"></th>
            </tr>
          </thead>
          <tbody>
            @for (order of filteredOrders(); track order.id) {
              <tr>
                <td>
                  <strong>{{ order.orderNumber }}</strong>
                </td>
                <td>{{ order.clientName }}</td>
                <td>{{ order.orderDate | date: 'dd/MM/yyyy' }}</td>
                <td>
                  <span [class]="'badge ' + statusClass(order.status)">{{
                    label(order.status)
                  }}</span>
                </td>
                <td>{{ order.totalHT | number: '1.2-2' }} DT</td>
                <td>
                  <strong>{{ order.totalTTC | number: '1.2-2' }} DT</strong>
                </td>
                <td>
                  <div class="table-actions">
                    <a
                      class="icon-button"
                      [routerLink]="['/orders', order.id]"
                      title="Voir le détail"
                      aria-label="Voir le détail"
                      ><svg viewBox="0 0 24 24">
                        <path
                          d="M12 5c-5.5 0-9.5 4.5-9.5 7S6.5 19 12 19s9.5-4.5 9.5-7S17.5 5 12 5Zm0 11c-3.3 0-6.2-2.4-7.5-4 1.3-1.6 4.2-4 7.5-4s6.2 2.4 7.5 4c-1.3 1.6-4.2 4-7.5 4Z"
                        /></svg
                    ></a>
                    @if (order.status === 'Draft') {
                      <a
                        class="icon-button"
                        [routerLink]="['/orders', order.id, 'edit']"
                        title="Modifier"
                        aria-label="Modifier"
                        ><svg viewBox="0 0 24 24">
                          <path d="m3 17.25 14.06-14.06 3.75 3.75L6.75 21H3v-3.75Z" /></svg
                      ></a>
                      <button
                        class="icon-button"
                        type="button"
                        (click)="validate(order)"
                        title="Valider"
                        aria-label="Valider"
                      >
                        <svg viewBox="0 0 24 24">
                          <path d="m9 16.17-4.17-4.17L3.4 13.42 9 19l12-12-1.41-1.42Z" />
                        </svg>
                      </button>
                      <button
                        class="icon-button danger"
                        type="button"
                        (click)="remove(order)"
                        title="Supprimer"
                        aria-label="Supprimer"
                      >
                        <svg viewBox="0 0 24 24">
                          <path
                            d="M7 21a2 2 0 0 1-2-2V7h14v12a2 2 0 0 1-2 2H7Zm3-3h2v-8h-2v8Zm4 0h2v-8h-2v8ZM9 3V1h6v2h5v2H4V3h5Z"
                          />
                        </svg>
                      </button>
                    }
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
export class OrderListComponent implements OnInit {
  private service = inject(OrderService);
  readonly orders = signal<Order[]>([]);
  readonly loading = signal(true);
  readonly message = signal('');
  readonly error = signal('');
  readonly search = signal('');
  readonly statusFilter = signal('');
  readonly dateFrom = signal('');
  readonly dateTo = signal('');

  ngOnInit() {
    const navigationMessage = history.state?.message as string | undefined;
    if (navigationMessage) this.message.set(navigationMessage);
    this.load();
  }
  label(status: string) {
    return STATUS_LABELS[status] ?? status;
  }
  statusClass(status: string) {
    return status === 'Validated'
      ? 'badge-green'
      : status === 'Cancelled'
        ? 'badge-red'
        : 'badge-yellow';
  }

  load() {
    this.loading.set(true);
    this.service.getAll().subscribe({
      next: (data) => {
        this.orders.set(data);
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
  statusSelect(event: Event) {
    return (event.target as HTMLSelectElement).value;
  }
  dateInput(event: Event) {
    return (event.target as HTMLInputElement).value;
  }
  resetFilters() {
    this.search.set('');
    this.statusFilter.set('');
    this.dateFrom.set('');
    this.dateTo.set('');
  }
  filteredOrders() {
    const term = this.search().trim().toLowerCase();
    return this.orders().filter((order) => {
      const matchesSearch =
        !term ||
        `${order.orderNumber} ${order.clientName} ${order.status}`.toLowerCase().includes(term);
      const matchesStatus = !this.statusFilter() || order.status === this.statusFilter();
      const orderTime = new Date(order.orderDate).getTime();
      const matchesFrom =
        !this.dateFrom() || orderTime >= new Date(`${this.dateFrom()}T00:00:00`).getTime();
      const matchesTo =
        !this.dateTo() || orderTime <= new Date(`${this.dateTo()}T23:59:59`).getTime();
      return matchesSearch && matchesStatus && matchesFrom && matchesTo;
    });
  }

  validate(order: Order) {
    this.service.validate(order.id).subscribe({
      next: () => {
        this.message.set('Commande validée, stock mis à jour.');
        this.error.set('');
        this.load();
      },
      error: (e) => {
        this.error.set(extractError(e));
        this.message.set('');
      },
    });
  }

  remove(order: Order) {
    if (!confirm('Supprimer cette commande ?')) return;
    this.service.delete(order.id).subscribe({
      next: () => {
        this.message.set('Commande supprimée avec succès.');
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
