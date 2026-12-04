import { DecimalPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Client, Order, Product } from '../models';
import { ClientService } from '../services/clientService';
import { OrderService } from '../services/orderService';
import { ProductService } from '../services/productService';
import { LOW_STOCK_THRESHOLD, STATUS_LABELS, extractError, getStockLevel } from '../utils';

interface MonthPoint {
  label: string;
  orders: number;
  revenue: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, DecimalPipe, DatePipe],
  template: `
    @if (loading()) {
      <div class="card state-box"><div><div class="spinner"></div><strong>Chargement du tableau de bord</strong></div></div>
    } @else {
      @if (error()) { <div class="alert-error">{{ error() }}</div> }

      <section class="dashboard-stats">
        <article class="stat-card card">
          <div class="stat-icon stat-icon-blue"><svg viewBox="0 0 24 24"><path d="M16 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm8 1c-2.67 0-8 1.34-8 4v3h16v-3c0-2.66-5.33-4-8-4ZM8 14c-2.83 0-6 1.17-6 3v3h6v-3c0-.85.35-1.63.98-2.31A8.7 8.7 0 0 0 8 14Z"/></svg></div>
          <div><span>Clients</span><strong>{{ clients().length }}</strong><small>Clients enregistrés</small></div>
        </article>
        <article class="stat-card card">
          <div class="stat-icon stat-icon-violet"><svg viewBox="0 0 24 24"><path d="m12 2 9 5-9 5-9-5 9-5Zm-7 8.2 6 3.3v7.1l-6-3.3v-7.1Zm8 10.4v-7.1l6-3.3v7.1l-6 3.3Z"/></svg></div>
          <div><span>Produits</span><strong>{{ products().length }}</strong><small>{{ outOfStockCount() }} en rupture</small></div>
        </article>
        <article class="stat-card card">
          <div class="stat-icon stat-icon-green"><svg viewBox="0 0 24 24"><path d="M7 3h10v2h3v16H4V5h3V3Zm2 2h6V3H9v2Zm-3 4v10h12V9H6Z"/></svg></div>
          <div><span>Commandes</span><strong>{{ orders().length }}</strong><small>{{ draftCount() }} en attente</small></div>
        </article>
        <article class="stat-card card">
          <div class="stat-icon stat-icon-orange"><svg viewBox="0 0 24 24"><path d="M11 2h2v3h5v2h-5v3h3.5c2.76 0 5 2.24 5 5s-2.24 5-5 5H13v2h-2v-2H6v-2h5v-3H7.5C4.74 15 2.5 12.76 2.5 10S4.74 5 7.5 5H9V2h2Zm2 8v3h3.5a1.5 1.5 0 1 1 0 3H13v-6h-2V7H7.5A2.5 2.5 0 0 0 5 9.5 2.5 2.5 0 0 0 7.5 12H11V7H9v3h4Z"/></svg></div>
          <div><span>Chiffre d'affaires</span><strong>{{ totalRevenue() | number:'1.2-2' }} DT</strong><small>Total TTC des commandes</small></div>
        </article>
        <article class="stat-card card">
          <a class="stat-card-link" [routerLink]="['/products']" [queryParams]="{ stock: 'low' }">
            <div class="stat-icon stat-icon-orange"><svg viewBox="0 0 24 24"><path d="M1 21h22L12 2 1 21Zm12-3h-2v-2h2v2Zm0-4h-2v-4h2v4Z"/></svg></div>
            <div><span>Stock faible</span><strong>{{ lowStockCount() }}</strong><small>Entre 1 et {{ lowStockThreshold }} unités</small></div>
          </a>
        </article>
      </section>

      <section class="dashboard-grid">
        <article class="card chart-card">
          <div class="section-heading"><div><h2>Commandes</h2><p>Évolution sur 6 mois</p></div></div>
          @if (monthly().some(hasOrderActivity)) {
            <div class="bar-chart" aria-label="Nombre de commandes par mois">
              @for (point of monthly(); track point.label) {
                <div class="bar-column">
                  <span class="bar-value">{{ point.orders }}</span>
                  <div class="bar-track"><div class="bar bar-orders" [style.height.%]="orderBarHeight(point)"></div></div>
                  <span class="bar-label">{{ point.label }}</span>
                </div>
              }
            </div>
          } @else {
            <div class="mini-empty">Aucune commande sur les 6 derniers mois.</div>
          }
        </article>
        <article class="card chart-card">
          <div class="section-heading"><div><h2>Chiffre d'affaires</h2><p>Évolution sur 6 mois</p></div></div>
          @if (monthly().some(hasRevenueActivity)) {
            <div class="bar-chart" aria-label="Chiffre d'affaires par mois">
              @for (point of monthly(); track point.label) {
                <div class="bar-column">
                  <span class="bar-value">{{ point.revenue | number:'1.0-0' }}</span>
                  <div class="bar-track"><div class="bar bar-revenue" [style.height.%]="revenueBarHeight(point)"></div></div>
                  <span class="bar-label">{{ point.label }}</span>
                </div>
              }
            </div>
          } @else {
            <div class="mini-empty">Aucun chiffre d'affaires sur les 6 derniers mois.</div>
          }
        </article>
      </section>

      <section class="dashboard-grid dashboard-grid-bottom">
        <article class="card activity-card">
          <div class="section-heading">
            <div><h2>Commandes récentes</h2><p>Dernières commandes enregistrées</p></div>
            <a routerLink="/orders" class="text-link">Voir tout</a>
          </div>
          @if (recentOrders().length) {
            <div class="activity-list">
              @for (order of recentOrders(); track order.id) {
                <a [routerLink]="['/orders', order.id]" class="activity-row">
                  <div class="activity-icon"><svg viewBox="0 0 24 24"><path d="M7 3h10v2h3v16H4V5h3V3Zm2 2h6V3H9v2Zm-3 4v10h12V9H6Z"/></svg></div>
                  <div class="activity-copy"><strong>{{ order.orderNumber }}</strong><span>{{ order.clientName }}</span></div>
                  <div class="activity-meta"><strong>{{ order.totalTTC | number:'1.2-2' }} DT</strong><span [class]="'badge ' + statusClass(order.status)">{{ statusLabel(order.status) }}</span></div>
                </a>
              }
            </div>
          } @else {
            <div class="mini-empty">Aucune commande enregistrée.</div>
          }
        </article>

        <article class="card activity-card">
          <div class="section-heading">
            <div><h2>Clients récents</h2><p>Derniers clients ajoutés</p></div>
            <a routerLink="/clients" class="text-link">Voir tout</a>
          </div>
          @if (recentClients().length) {
            <div class="activity-list">
              @for (client of recentClients(); track client.id) {
                <a [routerLink]="['/clients', client.id]" class="activity-row">
                  <div class="initial-avatar">{{ initials(client) }}</div>
                  <div class="activity-copy"><strong>{{ client.lastName }} {{ client.firstNameOrCompany }}</strong><span>{{ client.email }}</span></div>
                  <span class="activity-date">{{ client.createdAt | date:'dd/MM/yyyy' }}</span>
                </a>
              }
            </div>
          } @else {
            <div class="mini-empty">Aucun client enregistré.</div>
          }
        </article>
      </section>

      @if (outOfStockCount() > 0) {
        <section class="card low-stock-card">
          <div class="section-heading"><div><h2>Produits en rupture</h2><p>Produits dont le stock est égal à zéro</p></div></div>
          <div class="stock-list">
            @for (product of outOfStockProducts(); track product.id) {
              <a [routerLink]="['/products', product.id]" class="stock-row"><div><strong>{{ product.name }}</strong><span>{{ product.reference }}</span></div><span class="badge badge-red">Rupture</span></a>
            }
          </div>
        </section>
      }
      @if (lowStockProducts().length > 0) {
        <section class="card low-stock-card" style="margin-top:14px">
          <div class="section-heading">
            <div><h2>Produits à stock faible</h2><p>Produits avec une quantité comprise entre 1 et {{ lowStockThreshold }} unités</p></div>
            <a [routerLink]="['/products']" [queryParams]="{ stock: 'low' }" class="text-link">Voir tout</a>
          </div>
          <div class="stock-list">
            @for (product of lowStockProducts(); track product.id) {
              <a [routerLink]="['/products', product.id]" class="stock-row"><div><strong>{{ product.name }}</strong><span>{{ product.reference }}</span></div><span class="badge badge-yellow">{{ product.stockQuantity }} restant</span></a>
            }
          </div>
        </section>
      }
    }
  `,
  styles: `
    .dashboard-stats { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:14px; margin-bottom:14px; }
    .stat-card { min-height:118px; display:flex; align-items:center; gap:14px; padding:18px; }
    .stat-card-link { width:100%; display:flex; align-items:center; gap:14px; color:inherit; text-decoration:none; }
    .stat-card > div:last-child { min-width:0; }
    .stat-card span,.stat-card small { display:block; color:#718096; }
    .stat-card span { font-size:12px; font-weight:600; }
    .stat-card strong { display:block; margin:6px 0 4px; font-size:24px; line-height:1; white-space:nowrap; }
    .stat-card small { font-size:11px; }
    .stat-icon { width:46px;height:46px;display:grid;place-items:center;flex:0 0 auto;border-radius:11px; }
    .stat-icon svg { width:22px;fill:currentColor; }
    .stat-icon-blue { color:#456ed1;background:#edf2ff; }.stat-icon-violet{color:#7861bd;background:#f1eefb}.stat-icon-green{color:#2d8a67;background:#eaf7ef}.stat-icon-orange{color:#b47a22;background:#fff4df}
    .dashboard-grid { display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-bottom:14px; }
    .chart-card,.activity-card,.low-stock-card { padding:18px; }
    .section-heading { display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:14px; }
    .section-heading h2 { margin:0;font-size:15px; }.section-heading p{margin:5px 0 0;color:#718096;font-size:11px}
    .text-link { color:#3b67d6;font-size:12px;font-weight:700;text-decoration:none; }
    .bar-chart { height:210px;display:flex;align-items:flex-end;gap:12px;padding-top:18px;border-bottom:1px solid #edf0f4; }
    .bar-column { height:100%;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:6px;min-width:0; }
    .bar-track { width:100%;max-width:42px;height:145px;display:flex;align-items:flex-end;border-radius:6px 6px 0 0;background:#f2f4f8;overflow:hidden; }
    .bar { width:100%;min-height:3px;border-radius:6px 6px 0 0;transition:height .35s ease; }.bar-orders{background:#6686d8}.bar-revenue{background:#49a57d}
    .bar-value { font-size:10px;font-weight:700;color:#718096; }.bar-label{height:24px;font-size:10px;color:#718096}
    .mini-empty { min-height:150px;display:grid;place-items:center;color:#718096;text-align:center;font-size:12px; }
    .activity-list { display:flex;flex-direction:column; }.activity-row{min-height:64px;display:flex;align-items:center;gap:11px;border-top:1px solid #edf0f4;text-decoration:none;color:inherit}.activity-row:first-child{border-top:0}
    .activity-icon,.initial-avatar { width:38px;height:38px;display:grid;place-items:center;flex:0 0 auto;border-radius:9px;background:#eef2fb;color:#5573bd}.activity-icon svg{width:18px;fill:currentColor}.initial-avatar{border-radius:50%;background:#edf2ff;font-size:11px;font-weight:700}
    .activity-copy { min-width:0;flex:1}.activity-copy strong,.activity-copy span{display:block}.activity-copy strong{font-size:12px}.activity-copy span{margin-top:4px;color:#718096;font-size:11px}.activity-meta{text-align:right}.activity-meta strong{display:block;font-size:11px}.activity-meta .badge{margin-top:4px}.activity-date{color:#718096;font-size:11px}
    .stock-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.stock-row{display:flex;align-items:center;justify-content:space-between;border:1px solid #edf0f4;border-radius:8px;padding:10px 12px;text-decoration:none}.stock-row strong,.stock-row span{display:block}.stock-row strong{font-size:12px}.stock-row div span{margin-top:3px;color:#718096;font-size:10px}
    @media(max-width:1100px){.dashboard-stats{grid-template-columns:repeat(3,minmax(0,1fr))}}
    @media(max-width:720px){.dashboard-stats,.dashboard-grid,.stock-list{grid-template-columns:1fr}.stat-card{min-height:104px}.activity-meta{display:none}.bar-chart{gap:5px}}
  `,
})
export class DashboardComponent implements OnInit {
  private clientService = inject(ClientService);
  private productService = inject(ProductService);
  private orderService = inject(OrderService);

  readonly clients = signal<Client[]>([]);
  readonly products = signal<Product[]>([]);
  readonly orders = signal<Order[]>([]);
  readonly monthly = signal<MonthPoint[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  ngOnInit() {
    forkJoin({
      clients: this.clientService.getAll(),
      products: this.productService.getAll(),
      orders: this.orderService.getAll(),
    }).subscribe({
      next: (data) => {
        this.clients.set(data.clients);
        this.products.set(data.products);
        this.orders.set(data.orders);
        this.monthly.set(this.buildMonthlyPoints(data.orders));
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractError(err));
        this.loading.set(false);
      },
    });
  }

  outOfStockCount() { return this.products().filter((p) => p.stockQuantity === 0).length; }
  outOfStockProducts() { return this.products().filter((p) => p.stockQuantity === 0).slice(0, 8); }
  lowStockCount() { return this.products().filter((p) => getStockLevel(p.stockQuantity) === 'low').length; }
  lowStockProducts() { return this.products().filter((p) => getStockLevel(p.stockQuantity) === 'low').slice(0, 8); }
  readonly lowStockThreshold = LOW_STOCK_THRESHOLD;
  draftCount() { return this.orders().filter((o) => o.status === 'Draft').length; }
  totalRevenue() { return this.orders().reduce((sum, order) => sum + Number(order.totalTTC), 0); }
  recentOrders() { return [...this.orders()].sort((a,b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime()).slice(0,5); }
  recentClients() { return [...this.clients()].sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0,5); }
  statusLabel(status: string) { return STATUS_LABELS[status] ?? status; }
  statusClass(status: string) { return status === 'Validated' ? 'badge-green' : status === 'Cancelled' ? 'badge-red' : 'badge-yellow'; }
  initials(client: Client) { return `${client.lastName?.charAt(0) ?? ''}${client.firstNameOrCompany?.charAt(0) ?? ''}`.toUpperCase(); }
  hasOrderActivity = (point: MonthPoint) => point.orders > 0;
  hasRevenueActivity = (point: MonthPoint) => point.revenue > 0;
  orderBarHeight(point: MonthPoint) { const max = Math.max(...this.monthly().map((p) => p.orders), 1); return point.orders / max * 100; }
  revenueBarHeight(point: MonthPoint) { const max = Math.max(...this.monthly().map((p) => p.revenue), 1); return point.revenue / max * 100; }

  private buildMonthlyPoints(orders: Order[]): MonthPoint[] {
    const points: MonthPoint[] = [];
    const now = new Date();
    for (let offset = 5; offset >= 0; offset--) {
      const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const monthOrders = orders.filter((order) => {
        const orderDate = new Date(order.orderDate);
        return orderDate.getFullYear() === date.getFullYear() && orderDate.getMonth() === date.getMonth();
      });
      points.push({
        label: date.toLocaleDateString('fr-FR', { month: 'short' }),
        orders: monthOrders.length,
        revenue: monthOrders.reduce((sum, order) => sum + Number(order.totalTTC), 0),
      });
    }
    return points;
  }
}
