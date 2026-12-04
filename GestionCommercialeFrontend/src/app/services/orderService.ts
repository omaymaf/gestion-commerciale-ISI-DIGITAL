import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Order, OrderInput } from '../models';
import { API_URL } from '../utils';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private http = inject(HttpClient);
  private url = `${API_URL}/orders`;

  getAll() {
    return this.http.get<Order[]>(this.url);
  }
  getById(id: number) {
    return this.http.get<Order>(`${this.url}/${id}`);
  }
  create(order: OrderInput) {
    return this.http.post<Order>(this.url, order);
  }
  update(id: number, order: OrderInput) {
    return this.http.put<Order>(`${this.url}/${id}`, order);
  }
  delete(id: number) {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
  validate(id: number) {
    return this.http.post<Order>(`${this.url}/${id}/validate`, {});
  }
}
