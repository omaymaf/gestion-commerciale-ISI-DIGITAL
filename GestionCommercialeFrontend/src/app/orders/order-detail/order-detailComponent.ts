import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DatePipe, DecimalPipe } from '@angular/common';
import { OrderService } from '../../services/orderService';
import { Order } from '../../models';
import { STATUS_LABELS, extractError } from '../../utils';
import { Client } from '../../models';
import { ClientService } from '../../services/clientService';
import { OrderPdfService, OrderDocumentType } from '../../services/orderPdfService';

@Component({
  selector: 'app-order-detail',
  standalone: true,
  imports: [RouterLink, DatePipe, DecimalPipe],
  template: `
    @if (loading()) {
      <div class="card state-box"><div><div class="spinner"></div><strong>Chargement de la commande</strong></div></div>
    } @else {
      @if (error()) { <div class="alert-error">{{ error() }}</div> }
      @if (clientLoadError()) { <div class="alert-error">{{ clientLoadError() }} Le nom de la commande reste affiché dans le PDF.</div> }
      @if (order()) {
        <section class="page-header">
          <div><h2>Commande {{ order()?.orderNumber }}</h2><p>Informations détaillées de la commande.</p></div>
          <div class="detail-actions">
            @if (order()?.status === 'Draft') { <a class="secondary-button" [routerLink]="['/orders', order()?.id, 'edit']">Modifier</a> }
            <select class="form-select document-type" [value]="documentType()" (change)="documentType.set(documentSelect($event))" aria-label="Type de document">
              <option value="invoice">Facture</option>
              <option value="order">Bon de commande</option>
            </select>
            <button class="primary-button" type="button" [disabled]="exporting()" (click)="exportPdf()">Exporter en PDF</button>
            <button class="secondary-button" type="button" [disabled]="exporting()" (click)="openPdf()">Ouvrir / imprimer</button>
          </div>
        </section>
        <section class="card detail-card">
          <div class="detail-grid">
            <div><span>Client</span><strong>{{ order()?.clientName }}</strong></div>
            <div><span>Date</span><strong>{{ order()?.orderDate | date:'dd/MM/yyyy HH:mm' }}</strong></div>
            <div><span>Statut</span><strong>{{ statusLabel() }}</strong></div>
          </div>
          <div class="table-card" style="margin-top:18px">
            <table class="data-table">
              <thead><tr><th>Produit</th><th>Quantité</th><th>Prix unitaire HT</th><th>Total ligne</th></tr></thead>
              <tbody>
                @for (line of order()?.lines ?? []; track line.productId) {
                  <tr><td><strong>{{ line.productName }}</strong></td><td>{{ line.quantity }}</td><td>{{ line.unitPrice | number:'1.2-2' }} DT</td><td><strong>{{ line.lineTotal | number:'1.2-2' }} DT</strong></td></tr>
                }
              </tbody>
            </table>
          </div>
          <div class="detail-total">
            <div><span>Total HT</span><strong>{{ order()?.totalHT | number:'1.2-2' }} DT</strong></div>
            <div><span>Total TTC</span><strong>{{ order()?.totalTTC | number:'1.2-2' }} DT</strong></div>
          </div>
        </section>
        <div class="form-actions" style="max-width:1100px">
          <a class="secondary-button" routerLink="/orders">Retour aux commandes</a>
        </div>
      }
    }
  `,
  styles: `
    .detail-card{max-width:1100px;padding:22px}.detail-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.detail-grid div{border:1px solid #edf0f4;border-radius:9px;padding:14px}.detail-grid span{display:block;color:#718096;font-size:11px}.detail-grid strong{display:block;margin-top:5px;font-size:13px}.detail-total{width:min(320px,100%);margin:16px 0 0 auto}.detail-total div{display:flex;justify-content:space-between;padding:7px 0;font-size:13px}.detail-total span{color:#718096}
    .detail-actions{display:flex;align-items:center;gap:8px}.document-type{width:170px}
    @media(max-width:720px){.detail-grid{grid-template-columns:1fr}.detail-card{padding:14px}}
    @media(max-width:980px){.page-header{align-items:flex-start}.detail-actions{flex-wrap:wrap}}
  `,
})
export class OrderDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private service = inject(OrderService);
  private clientService = inject(ClientService);
  private pdfService = inject(OrderPdfService);
  readonly order = signal<Order | undefined>(undefined);
  readonly client = signal<Client | undefined>(undefined);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly exporting = signal(false);
  readonly documentType = signal<OrderDocumentType>('invoice');
  readonly clientLoadError = signal('');

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.service.getById(id).subscribe({
      next: (order) => {
        this.order.set(order);
        this.loading.set(false);
        this.clientService.getById(order.clientId).subscribe({
          next: (client) => this.client.set(client),
          error: () => this.clientLoadError.set('Les informations détaillées du client n’ont pas pu être chargées.'),
        });
      },
      error: (e) => { this.error.set(extractError(e)); this.loading.set(false); },
    });
  }

  documentSelect(event: Event) {
    return (event.target as HTMLSelectElement).value as OrderDocumentType;
  }

  async exportPdf() {
    const order = this.order();
    if (!order || !order.lines?.length) {
      this.error.set('Cette commande ne contient aucune ligne exploitable pour générer un document.');
      return;
    }
    this.exporting.set(true);
    this.error.set('');
    try {
      await this.pdfService.export(order, this.client(), this.documentType());
    } catch {
      this.error.set('Impossible de générer le PDF. Réessayez.');
    } finally {
      this.exporting.set(false);
    }
  }

  async openPdf() {
    const order = this.order();
    if (!order || !order.lines?.length) {
      this.error.set('Cette commande ne contient aucune ligne exploitable pour générer un document.');
      return;
    }
    this.exporting.set(true);
    this.error.set('');
    try {
      await this.pdfService.open(order, this.client(), this.documentType());
    } catch {
      this.error.set('Impossible d’ouvrir le PDF. Réessayez.');
    } finally {
      this.exporting.set(false);
    }
  }

  statusLabel() {
    const order = this.order();
    return order ? (STATUS_LABELS[order.status] ?? order.status) : '';
  }
}
