import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ProductService } from '../../services/productService';
import { Product } from '../../models';
import { extractError, getStockLevel } from '../../utils';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [RouterLink, DatePipe, DecimalPipe],
  template: `
    <section class="page-header">
      <div><h2>Gestion des produits</h2><p>Consultez le catalogue, les prix et les stocks disponibles.</p></div>
      <a class="primary-button" routerLink="/products/new"><span aria-hidden="true">+</span> Nouveau produit</a>
    </section>
    @if (message()) { <div class="alert-success">{{ message() }}</div> }
    @if (error()) { <div class="alert-error">{{ error() }}</div> }
    <div class="toolbar">
      <div class="search-box">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4a6 6 0 1 0 3.75 10.69L19.7 21l1.3-1.3-5.69-5.95A6 6 0 0 0 10 4Zm0 2a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z"/></svg>
        <input type="search" [value]="search()" (input)="search.set(searchInput($event))" placeholder="Rechercher un produit..." aria-label="Rechercher un produit" />
      </div>
      <select class="form-select" style="width:auto;min-width:180px" [value]="stockFilter()" (change)="stockFilter.set(stockSelect($event))" aria-label="Filtrer par niveau de stock">
        <option value="">Tous les produits</option>
        <option value="low">Stock faible</option>
        <option value="out">Rupture de stock</option>
      </select>
      @if (search() || stockFilter()) {
        <button class="secondary-button" type="button" (click)="resetFilters()">Réinitialiser</button>
      }
      <span class="result-count">{{ filteredProducts().length }} résultat(s)</span>
    </div>
    @if (loading()) {
      <div class="card state-box"><div><div class="spinner"></div><strong>Chargement des produits</strong></div></div>
    } @else if (filteredProducts().length === 0) {
      <div class="card state-box"><div><strong>{{ search() || stockFilter() ? 'Aucun résultat' : 'Aucun produit enregistré' }}</strong><p>{{ search() || stockFilter() ? 'Modifiez vos critères de recherche.' : 'Ajoutez votre premier produit.' }}</p></div></div>
    } @else {
      <div class="card table-card">
        <table class="data-table">
          <thead><tr><th>Référence</th><th>Nom du produit</th><th>Prix HT</th><th>Stock</th><th>Créé le</th><th aria-label="Actions"></th></tr></thead>
          <tbody>
            @for (product of filteredProducts(); track product.id) {
              <tr>
                <td><span class="badge badge-gray">{{ product.reference }}</span></td>
                <td><strong>{{ product.name }}</strong></td>
                <td>{{ product.unitPriceHT | number:'1.2-2' }} DT</td>
                <td>
                  @if (getStockLevel(product.stockQuantity) === 'out') { <span class="badge badge-red">Rupture · 0</span> }
                  @else if (getStockLevel(product.stockQuantity) === 'low') { <span class="badge badge-yellow">{{ product.stockQuantity }} restant</span> }
                  @else { <span class="badge badge-green">{{ product.stockQuantity }} en stock</span> }
                </td>
                <td>{{ product.createdAt | date:'dd/MM/yyyy' }}</td>
                <td>
                  <div class="table-actions">
                    <a class="icon-button" [routerLink]="['/products', product.id]" title="Voir le détail" aria-label="Voir le détail"><svg viewBox="0 0 24 24"><path d="M12 5c-5.5 0-9.5 4.5-9.5 7S6.5 19 12 19s9.5-4.5 9.5-7S17.5 5 12 5Zm0 11c-3.3 0-6.2-2.4-7.5-4 1.3-1.6 4.2-4 7.5-4s6.2 2.4 7.5 4c-1.3 1.6-4.2 4-7.5 4Z"/></svg></a>
                    <a class="icon-button" [routerLink]="['/products', product.id, 'edit']" title="Modifier" aria-label="Modifier"><svg viewBox="0 0 24 24"><path d="m3 17.25 14.06-14.06 3.75 3.75L6.75 21H3v-3.75Z"/></svg></a>
                    <button class="icon-button danger" type="button" (click)="remove(product)" title="Supprimer" aria-label="Supprimer"><svg viewBox="0 0 24 24"><path d="M7 21a2 2 0 0 1-2-2V7h14v12a2 2 0 0 1-2 2H7Zm3-3h2v-8h-2v8Zm4 0h2v-8h-2v8ZM9 3V1h6v2h5v2H4V3h5Z"/></svg></button>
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
export class ProductListComponent implements OnInit {
  private service = inject(ProductService);
  private route = inject(ActivatedRoute);
  readonly products = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly message = signal('');
  readonly error = signal('');
  readonly search = signal('');
  readonly stockFilter = signal('');
  readonly getStockLevel = getStockLevel;

  ngOnInit() {
    const navigationMessage = history.state?.message as string | undefined;
    if (navigationMessage) this.message.set(navigationMessage);
    const stockQuery = this.route.snapshot.queryParamMap.get('stock');
    if (stockQuery === 'low' || stockQuery === 'out') this.stockFilter.set(stockQuery);
    this.load();
  }

  load() {
    this.loading.set(true);
    this.service.getAll().subscribe({
      next: (data) => {
        this.products.set(data);
        this.error.set('');
        this.loading.set(false);
      },
      error: (e) => { this.error.set(extractError(e)); this.loading.set(false); },
    });
  }

  searchInput(event: Event) { return (event.target as HTMLInputElement).value; }
  stockSelect(event: Event) { return (event.target as HTMLSelectElement).value; }
  resetFilters() {
    this.search.set('');
    this.stockFilter.set('');
  }
  filteredProducts() {
    const term = this.search().trim().toLowerCase();
    return this.products().filter((product) => {
      const matchesSearch = !term ||
        `${product.reference} ${product.name} ${product.description ?? ''}`.toLowerCase().includes(term);
      const level = getStockLevel(product.stockQuantity);
      const matchesStock = !this.stockFilter() || level === this.stockFilter();
      return matchesSearch && matchesStock;
    });
  }

  remove(product: Product) {
    if (!confirm('Supprimer ce produit ?')) return;
    this.service.delete(product.id).subscribe({
      next: () => {
        this.message.set('Produit supprimé avec succès.');
        this.error.set('');
        this.load();
      },
      error: (e) => { this.error.set(extractError(e)); this.message.set(''); },
    });
  }
}
