import { Component, OnInit, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ClientService } from '../../services/clientService';
import { ProductService } from '../../services/productService';
import { OrderService } from '../../services/orderService';
import { Client, Product } from '../../models';
import { VAT_RATE, extractError } from '../../utils';

@Component({
  selector: 'app-order-form',
  standalone: true,
  imports: [ReactiveFormsModule, DecimalPipe],
  template: `
    @if (loading()) {
      <div class="card state-box"><div><div class="spinner"></div><strong>Chargement de la commande</strong></div></div>
    } @else {
      @if (error()) { <div class="alert-error">{{ error() }}</div> }
      <section class="page-header">
        <div><h2>{{ id ? 'Modifier la commande' : 'Nouvelle commande' }}</h2><p>Sélectionnez le client et les produits de la commande.</p></div>
      </section>
      <form class="card form-card order-form-card" [formGroup]="form" (ngSubmit)="save()">
        <div class="form-field" style="max-width:420px">
          <label>Client <span class="required">*</span></label>
          <select class="form-select" formControlName="clientId">
            <option [ngValue]="null" disabled>Choisir un client</option>
            @for (client of clients; track client.id) {
              <option [ngValue]="client.id">{{ client.lastName }} {{ client.firstNameOrCompany }}</option>
            }
          </select>
          @if (form.controls.clientId.invalid && form.controls.clientId.touched) { <span class="field-error">Le client est obligatoire.</span> }
        </div>

        <div class="order-lines-header">
          <h3>Lignes de commande</h3>
          <button type="button" class="secondary-button" (click)="addLine()">+ Ajouter un produit</button>
        </div>

        <div formArrayName="lines" class="order-lines">
          @for (line of lines.controls; track $index) {
            <div class="order-line" [formGroupName]="$index">
              <div class="form-field">
                <label>Produit</label>
                <select class="form-select" formControlName="productId">
                  <option [ngValue]="null" disabled>Choisir un produit</option>
                  @for (product of products; track product.id) {
                    <option [ngValue]="product.id">{{ product.name }} · stock {{ product.stockQuantity }}</option>
                  }
                </select>
              </div>
              <div class="form-field">
                <label>Quantité</label>
                <input type="number" min="1" class="form-control" formControlName="quantity" />
              </div>
              <div class="line-total">
                <span>Prix HT</span><strong>{{ priceOf(line) | number:'1.2-2' }} DT</strong>
              </div>
              <div class="line-total">
                <span>Total ligne</span><strong>{{ lineTotal(line) | number:'1.2-2' }} DT</strong>
              </div>
              <button type="button" class="icon-button danger" (click)="removeLine($index)" title="Retirer la ligne" aria-label="Retirer la ligne">×</button>
            </div>
          }
        </div>

        <div class="order-summary">
          <div><span>Total HT</span><strong>{{ totalHT | number:'1.2-2' }} DT</strong></div>
          <div><span>TVA (19 %)</span><strong>{{ totalHT * vatRate | number:'1.2-2' }} DT</strong></div>
          <div class="summary-total"><span>Total TTC</span><strong>{{ totalTTC | number:'1.2-2' }} DT</strong></div>
        </div>

        <div class="form-actions">
          <button class="secondary-button" type="button" (click)="cancel()">Annuler</button>
          <button class="primary-button" type="submit" [disabled]="saving()">{{ saving() ? 'Enregistrement...' : 'Enregistrer' }}</button>
        </div>
      </form>
    }
  `,
  styles: `
    .order-form-card { max-width:1100px }.order-lines-header{display:flex;align-items:center;justify-content:space-between;margin-top:26px;padding-top:20px;border-top:1px solid #e5e9f1}.order-lines-header h3{margin:0;font-size:15px}.order-lines{display:flex;flex-direction:column;gap:10px;margin-top:14px}.order-line{display:grid;grid-template-columns:minmax(220px,2fr) 110px 130px 130px 34px;align-items:end;gap:12px;border:1px solid #edf0f4;border-radius:9px;padding:12px}.order-line .icon-button{margin-bottom:4px}.line-total{min-height:42px;display:flex;flex-direction:column;justify-content:center}.line-total span{color:#718096;font-size:10px}.line-total strong{margin-top:3px;font-size:12px}.order-summary{width:min(380px,100%);margin:18px 0 0 auto;border:1px solid #edf0f4;border-radius:9px;padding:12px 14px}.order-summary div{display:flex;justify-content:space-between;padding:6px 0;font-size:12px}.order-summary span{color:#718096}.summary-total{margin-top:4px;border-top:1px solid #edf0f4;font-size:14px!important}.summary-total strong{color:#2f54b3}
    @media(max-width:760px){.order-lines-header{align-items:flex-start;gap:10px}.order-lines-header .secondary-button{padding-inline:9px}.order-line{grid-template-columns:1fr 100px 34px}.order-line .line-total:nth-of-type(1){grid-column:1}.order-line .line-total:nth-of-type(2){grid-column:2}.order-summary{margin-left:0}}
  `,
})
export class OrderFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private clientService = inject(ClientService);
  private productService = inject(ProductService);
  private orderService = inject(OrderService);

  id?: number;
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal('');
  clients: Client[] = [];
  products: Product[] = [];
  vatRate = VAT_RATE;

  form = this.fb.group({
    clientId: [null as number | null, Validators.required],
    lines: this.fb.array<FormGroup>([]),
  });

  get lines() { return this.form.controls.lines; }

  ngOnInit() {
    forkJoin({
      clients: this.clientService.getAll(),
      products: this.productService.getAll(),
    }).subscribe({
      next: (result) => {
        this.clients = result.clients;
        this.products = result.products;
        this.initOrder();
        this.loading.set(false);
      },
      error: (e) => { this.error.set(extractError(e)); this.loading.set(false); },
    });
  }

  private initOrder() {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (!idParam) { this.addLine(); return; }
    this.id = +idParam;
    this.loading.set(true);
    this.orderService.getById(this.id).subscribe({
      next: (order) => {
        this.form.patchValue({ clientId: order.clientId });
        order.lines.forEach((line) => this.addLine(line.productId, line.quantity));
        this.loading.set(false);
      },
      error: (e) => { this.error.set(extractError(e)); this.loading.set(false); },
    });
  }

  addLine(productId: number | null = null, quantity = 1) {
    this.lines.push(this.fb.group({
      productId: [productId, Validators.required],
      quantity: [quantity, [Validators.required, Validators.min(1)]],
    }));
  }
  removeLine(index: number) { this.lines.removeAt(index); }
  priceOf(line: FormGroup): number {
    const product = this.products.find((item) => item.id === line.value.productId);
    return product ? Number(product.unitPriceHT) : 0;
  }
  lineTotal(line: FormGroup): number { return this.priceOf(line) * (line.value.quantity || 0); }
  get totalHT(): number { return this.lines.controls.reduce((sum, line) => sum + this.lineTotal(line), 0); }
  get totalTTC(): number { return this.totalHT * (1 + this.vatRate); }

  save() {
    if (this.form.invalid || this.lines.length === 0) {
      this.form.markAllAsTouched();
      this.error.set('Choisissez un client et ajoutez au moins une ligne valide.');
      return;
    }
    this.saving.set(true);
    this.error.set('');
    const payload = { clientId: this.form.value.clientId!, lines: this.lines.value as { productId: number; quantity: number }[] };
    const successMessage = this.id ? 'Commande modifiée avec succès.' : 'Commande créée avec succès.';
    const handlers = {
      next: () => this.router.navigate(['/orders'], { state: { message: successMessage } }),
      error: (e: unknown) => { this.error.set(extractError(e)); this.saving.set(false); },
    };
    if (this.id) this.orderService.update(this.id, payload).subscribe(handlers);
    else this.orderService.create(payload).subscribe(handlers);
  }

  cancel() { this.router.navigate(['/orders']); }
}
