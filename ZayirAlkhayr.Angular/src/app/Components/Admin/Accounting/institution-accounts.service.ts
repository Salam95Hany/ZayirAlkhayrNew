import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

export interface InstitutionAccounts {
  income: number;
  expenses: number;
  net: number;
  totalCount: number;
  rows: {
    id: number;
    kind: 'Income' | 'Expenses';
    date?: string;
    party?: string;
    category?: string;
    method?: number;
    amount: number;
    details?: string;
  }[];
}

@Injectable({ providedIn: 'root' })
export class InstitutionAccountsService {
  private readonly http = inject(HttpClient);

  getPage(params: Record<string, number | string>) {
    return this.http.get<InstitutionAccounts>(environment.apiUrl + 'InstitutionAccounts', { params });
  }
}
