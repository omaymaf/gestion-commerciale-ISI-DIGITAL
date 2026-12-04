export interface Client {
  id: number;
  lastName: string;
  firstNameOrCompany: string;
  email: string;
  phone?: string;
  address?: string;
  createdAt: string;
}
export interface Product {
  id: number;
  reference: string;
  name: string;
  description?: string;
  unitPriceHT: number;
  stockQuantity: number;
  createdAt: string;
}
export interface OrderLine {
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}
export interface Order {
  id: number;
  orderNumber: string;
  clientId: number;
  clientName: string;
  orderDate: string;
  status: string;
  totalHT: number;
  totalTTC: number;
  lines: OrderLine[];
}
export interface OrderInput {
  clientId: number;
  lines: { productId: number; quantity: number }[];
}
