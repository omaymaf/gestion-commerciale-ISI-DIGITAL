import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Client } from '../models';
import { API_URL } from '../utils';

@Injectable({ providedIn: 'root' })
export class ClientService {
  private http = inject(HttpClient);
  private url = `${API_URL}/clients`;

  getAll() {
    return this.http.get<Client[]>(this.url);
  }
  getById(id: number) {
    return this.http.get<Client>(`${this.url}/${id}`);
  }
  create(client: Partial<Client>) {
    return this.http.post<Client>(this.url, client);
  }
  update(id: number, client: Partial<Client>) {
    return this.http.put<void>(`${this.url}/${id}`, client);
  }
  delete(id: number) {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
