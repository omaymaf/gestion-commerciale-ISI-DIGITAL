import { environment } from '../environments/environment';

export const API_URL = `${environment.apiUrl}/api`;
export const VAT_RATE = 0.19;
export const LOW_STOCK_THRESHOLD = 5;

export type StockLevel = 'normal' | 'low' | 'out';

export function getStockLevel(stockQuantity: number): StockLevel {
  if (stockQuantity === 0) return 'out';
  if (stockQuantity <= LOW_STOCK_THRESHOLD) return 'low';
  return 'normal';
}

export const STATUS_LABELS: Record<string, string> = {
  Draft: 'Brouillon',
  Validated: 'Validée',
  Cancelled: 'Annulée',
};

// Transforme une erreur HTTP de l'API en message lisible pour l'utilisateur
export function extractError(err: any): string {
  if (err?.error?.message) return err.error.message; // erreur métier : { message }
  if (err?.error?.errors) {
    // erreurs de validation .NET
    return (Object.values(err.error.errors).flat() as string[]).join(' ');
  }
  return 'Une erreur est survenue';
}
