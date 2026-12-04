import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ProductService } from '../../services/productService';
import { Product } from '../../models';
import { extractError, getStockLevel } from '../../utils';

@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    @if (loading()) {
      <div class="card state-box"><div><div class="spinner"></div><strong>Chargement du produit</strong></div></div>
    } @else {
      @if (error()) { <div class="alert-error">{{ error() }}</div> }
      <section class="page-header">
        <div>
          <h2>{{ isReadOnly ? 'Détail du produit' : id ? 'Modifier le produit' : 'Nouveau produit' }}</h2>
          <p>{{ isReadOnly ? 'Informations enregistrées pour ce produit.' : 'Renseignez les informations du produit.' }}</p>
        </div>
      </section>
      <form class="card form-card" [formGroup]="form" (ngSubmit)="save()">
        <div class="form-grid">
          <div class="form-field">
            <label>Référence <span class="required">*</span></label>
            <input class="form-control" formControlName="reference" placeholder="Ex. PROD-001" />
            @if (form.controls.reference.invalid && form.controls.reference.touched) { <span class="field-error">La référence est obligatoire.</span> }
          </div>
          <div class="form-field">
            <label>Nom du produit <span class="required">*</span></label>
            <input class="form-control" formControlName="name" placeholder="Nom du produit" />
            @if (form.controls.name.invalid && form.controls.name.touched) { <span class="field-error">Le nom est obligatoire.</span> }
          </div>
          <div class="form-field">
            <label>Prix unitaire HT <span class="required">*</span></label>
            <input type="number" step="0.01" class="form-control" formControlName="unitPriceHT" />
            @if (form.controls.unitPriceHT.invalid && form.controls.unitPriceHT.touched) { <span class="field-error">Le prix doit être supérieur à zéro.</span> }
          </div>
          <div class="form-field">
            <label>Quantité en stock <span class="required">*</span></label>
            <input type="number" class="form-control" formControlName="stockQuantity" />
            @if (form.controls.stockQuantity.invalid && form.controls.stockQuantity.touched) { <span class="field-error">Le stock ne peut pas être négatif.</span> }
          </div>
          <div class="form-field full">
            <label>Description</label>
            <textarea class="form-control" rows="4" formControlName="description" placeholder="Description du produit"></textarea>
          </div>
        </div>
        <div class="form-actions">
          <button class="secondary-button" type="button" (click)="back()">{{ isReadOnly ? 'Retour' : 'Annuler' }}</button>
          @if (!isReadOnly) {
            <button class="primary-button" type="submit" [disabled]="saving()">{{ saving() ? 'Enregistrement...' : 'Enregistrer' }}</button>
          }
        </div>
      </form>
    }
  `,
})
export class ProductFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private service = inject(ProductService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  id?: number;
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly isReadOnly = this.route.snapshot.data['readonly'] === true;

  form = this.fb.group({
    reference: ['', Validators.required],
    name: ['', Validators.required],
    description: [''],
    unitPriceHT: [0, [Validators.required, Validators.min(0.01)]],
    stockQuantity: [0, [Validators.required, Validators.min(0)]],
  });

  ngOnInit() {
    if (this.isReadOnly) this.form.disable();
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.id = +idParam;
      this.loading.set(true);
      this.service.getById(this.id).subscribe({
        next: (product) => { this.form.patchValue(product); this.loading.set(false); },
        error: (e) => { this.error.set(extractError(e)); this.loading.set(false); },
      });
    }
  }

  save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    this.error.set('');
    const data = this.form.value as Partial<Product>;
    const stockLevel = getStockLevel(Number(data.stockQuantity));
    const successMessage = stockLevel === 'out'
      ? 'Produit enregistré. Attention : le stock est en rupture.'
      : stockLevel === 'low'
        ? `Produit enregistré. Attention : le stock est faible (maximum ${data.stockQuantity} unités).`
        : this.id ? 'Produit modifié avec succès.' : 'Produit créé avec succès.';
    const handlers = {
      next: () => this.router.navigate(['/products'], { state: { message: successMessage } }),
      error: (e: unknown) => { this.error.set(extractError(e)); this.saving.set(false); },
    };
    if (this.id) this.service.update(this.id, data).subscribe(handlers);
    else this.service.create(data).subscribe(handlers);
  }

  back() { this.router.navigate(['/products']); }
}
