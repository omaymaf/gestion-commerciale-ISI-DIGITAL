import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Product } from '../models';
import { API_URL } from '../utils';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private http = inject(HttpClient);
  private url = `${API_URL}/products`;

  getAll() {
    return this.http.get<Product[]>(this.url);
  }
  getById(id: number) {
    return this.http.get<Product>(`${this.url}/${id}`);
  }
  create(product: Partial<Product>) {
    return this.http.post<Product>(this.url, product);
  }
  update(id: number, product: Partial<Product>) {
    return this.http.put<void>(`${this.url}/${id}`, product);
  }
  delete(id: number) {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
