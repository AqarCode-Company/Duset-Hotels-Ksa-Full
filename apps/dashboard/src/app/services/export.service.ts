import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ExportService {
  exportToCSV(data: Record<string, unknown>[], filename: string): void {
    const csv = this.convertToCSV(data);
    this.downloadFile(csv, filename, 'text/csv;charset=utf-8;');
  }

  exportToJSON(data: unknown[], filename: string): void {
    const json = JSON.stringify(data, null, 2);
    this.downloadFile(json, filename, 'application/json');
  }

  exportToExcel(data: Record<string, unknown>[], filename: string): void {
    // Excel-compatible CSV; formula-like text cells are neutralized in convertToCSV.
    const csv = this.convertToCSV(data);
    this.downloadFile(csv, filename, 'application/vnd.ms-excel;charset=utf-8;');
  }

  exportToPDF(data: unknown[], filename: string): void {
    // A real PDF renderer is required for PDF output; keep this text export explicit.
    const text = this.convertToText(data);
    this.downloadFile(text, filename, 'text/plain;charset=utf-8;');
  }

  private convertToCSV(data: Record<string, unknown>[]): string {
    if (!data?.length) {
      return '';
    }

    const firstRow = data[0];
    if (!firstRow) {
      return '';
    }

    const headers = Object.keys(firstRow);
    const escapeCell = (value: unknown): string => {
      const serialized =
        value === null || value === undefined
          ? ''
          : value instanceof Date
            ? value.toISOString()
            : typeof value === 'object'
              ? JSON.stringify(value) ?? String(value)
              : String(value);

      // Excel and LibreOffice may execute cells beginning with formula operators.
      // Treat leading whitespace/control characters as part of the dangerous prefix.
      const safeValue =
        typeof value === 'string' && /^[\u0000-\u0020\uFEFF]*[=+\-@]/.test(serialized)
          ? `'${serialized}`
          : serialized;

      return `"${safeValue.replace(/"/g, '""')}"`;
    };

    return [
      headers.map(escapeCell).join(','),
      ...data.map(row => headers.map(header => escapeCell(row[header])).join(','))
    ].join('\r\n');
  }

  private convertToText(data: unknown[]): string {
    return data.map(item => JSON.stringify(item)).join('\n');
  }

  private downloadFile(content: string, filename: string, mimeType: string): void {
    const blob = new Blob([content], { type: mimeType });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    window.URL.revokeObjectURL(url);
  }
}
