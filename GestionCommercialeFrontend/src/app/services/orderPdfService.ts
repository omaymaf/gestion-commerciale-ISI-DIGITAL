import { Injectable } from '@angular/core';
import type { jsPDF } from 'jspdf';
import { Client, Order } from '../models';

export type OrderDocumentType = 'invoice' | 'order';

@Injectable({ providedIn: 'root' })
export class OrderPdfService {
  async export(order: Order, client: Client | undefined, documentType: OrderDocumentType): Promise<void> {
    const pdf = await this.createDocument(order, client, documentType);
    pdf.save(this.fileName(order, documentType));
  }

  async open(order: Order, client: Client | undefined, documentType: OrderDocumentType): Promise<void> {
    const pdf = await this.createDocument(order, client, documentType);
    const blobUrl = pdf.output('bloburl');
    window.open(blobUrl, '_blank', 'noopener,noreferrer');
  }

  private async createDocument(order: Order, client: Client | undefined, documentType: OrderDocumentType): Promise<jsPDF> {
    const [{ jsPDF }, { default: autoTable }] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable'),
    ]);
    const pdf = new jsPDF();
    const title = documentType === 'invoice' ? 'FACTURE' : 'BON DE COMMANDE';
    const margin = 14;
    const right = 196;

    pdf.setFillColor(23, 35, 60);
    pdf.rect(0, 0, 210, 34, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(16);
    pdf.text('Gestion Commerciale', margin, 14);
    pdf.setFontSize(11);
    pdf.text(title, margin, 23);

    pdf.setTextColor(30, 41, 59);
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`N° ${order.orderNumber}`, margin, 45);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`Date : ${new Date(order.orderDate).toLocaleDateString('fr-FR')}`, margin, 51);
    pdf.text(`Statut : ${this.statusLabel(order.status)}`, margin, 57);

    pdf.setFont('helvetica', 'bold');
    pdf.text('CLIENT', right - 55, 45);
    pdf.setFont('helvetica', 'normal');
    pdf.text(client ? `${client.lastName} ${client.firstNameOrCompany}` : order.clientName, right - 55, 51);
    if (client?.email) pdf.text(client.email, right - 55, 57);
    if (client?.phone) pdf.text(client.phone, right - 55, 63);
    if (client?.address) pdf.text(pdf.splitTextToSize(client.address, 55), right - 55, 69);

    autoTable(pdf, {
      startY: 78,
      head: [['Produit', 'Qté', 'Prix unitaire HT', 'Total ligne']],
      body: order.lines.map((line) => [
        line.productName,
        String(line.quantity),
        `${this.amount(line.unitPrice)} DT`,
        `${this.amount(line.lineTotal)} DT`,
      ]),
      styles: { font: 'helvetica', fontSize: 9, textColor: [30, 41, 59], cellPadding: 3 },
      headStyles: { fillColor: [59, 103, 214], textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 253] },
      margin: { left: margin, right: margin },
    });

    const finalY = (pdf as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 78;
    const totalsY = Math.min(finalY + 16, 270);
    pdf.setDrawColor(225, 229, 235);
    pdf.line(margin, totalsY - 7, right, totalsY - 7);
    pdf.setFont('helvetica', 'normal');
    pdf.text('Total HT', margin, totalsY);
    pdf.text(`${this.amount(order.totalHT)} DT`, right, totalsY, { align: 'right' });
    pdf.setFont('helvetica', 'bold');
    pdf.text('Total TTC', margin, totalsY + 8);
    pdf.text(`${this.amount(order.totalTTC)} DT`, right, totalsY + 8, { align: 'right' });

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(113, 128, 150);
    pdf.text('Document généré depuis Gestion Commerciale', margin, 287);

    return pdf;
  }

  private amount(value: number): string {
    return Number(value).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  private statusLabel(status: string): string {
    const labels: Record<string, string> = {
      Draft: 'Brouillon',
      Validated: 'Validée',
      Cancelled: 'Annulée',
    };
    return labels[status] ?? status;
  }

  private fileName(order: Order, documentType: OrderDocumentType): string {
    const prefix = documentType === 'invoice' ? 'facture' : 'bon-de-commande';
    return `${prefix}-${order.orderNumber}.pdf`;
  }
}
