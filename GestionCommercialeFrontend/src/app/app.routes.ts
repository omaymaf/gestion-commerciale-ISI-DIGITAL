import { Routes } from '@angular/router';
import { ClientListComponent } from './clients/client-list/client-listComponent';
import { ClientFormComponent } from './clients/client-form/client-formComponent';
import { ProductListComponent } from './products/product-list/product-listComponent';
import { ProductFormComponent } from './products/product-form/product-formComponent';
import { OrderListComponent } from './orders/order-list/order-listComponent';
import { OrderFormComponent } from './orders/order-form/order-formComponent';
import { OrderDetailComponent } from './orders/order-detail/order-detailComponent';
import { DashboardComponent } from './dashboard/dashboardComponent';
import { LoginComponent } from './auth/login/login.component';
import { RegisterComponent } from './auth/register/register.component';
import { authGuard, guestGuard } from './auth/auth.guard';

export const routes: Routes = [
  { path: 'login', component: LoginComponent, canActivate: [guestGuard] },
  { path: 'register', component: RegisterComponent, canActivate: [guestGuard] },
  {
    path: '',
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: DashboardComponent },
      { path: 'clients', component: ClientListComponent },
      { path: 'clients/new', component: ClientFormComponent },
      { path: 'clients/:id/edit', component: ClientFormComponent },
      { path: 'clients/:id', component: ClientFormComponent, data: { readonly: true } },
      { path: 'products', component: ProductListComponent },
      { path: 'products/new', component: ProductFormComponent },
      { path: 'products/:id/edit', component: ProductFormComponent },
      { path: 'products/:id', component: ProductFormComponent, data: { readonly: true } },
      { path: 'orders', component: OrderListComponent },
      { path: 'orders/new', component: OrderFormComponent },
      { path: 'orders/:id/edit', component: OrderFormComponent },
      { path: 'orders/:id', component: OrderDetailComponent },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
