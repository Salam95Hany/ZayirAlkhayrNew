import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

export interface LedgerEntry {
  source: 'institution' | 'school' | 'other';
  origin: 'institution' | 'other' | 'payment' | 'settlement' | 'expense';
  id: number;
  date: string | null;
  party: string | null;
  category: string | null;
  details: string | null;
  reference: string | null;
  method: number | null;
  incoming: boolean;
  amount: number;
}
export interface LedgerSummary {
  income: number;
  expenses: number;
  net: number;
  sources: { source: LedgerEntry['source']; income: number; expenses: number; net: number }[];
}
export interface LedgerPage {
  income: number;
  expenses: number;
  net: number;
  totalCount: number;
  rows: LedgerEntry[];
}
@Injectable({ providedIn: 'root' })
export class AccountingLedgerService {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl + 'AccountingLedger';

  getPage(params: Record<string, string | number>) {
    return this.http.get<LedgerPage>(this.url, { params });
  }
  getSummary(params: Record<string, string>) {
    return this.http.get<LedgerSummary>(this.url + '/summary', { params });
  }
  getEntry(origin: string, id: string) {
    return this.http.get<LedgerEntry>(this.url + '/' + encodeURIComponent(origin) + '/' + encodeURIComponent(id));
  }
}
