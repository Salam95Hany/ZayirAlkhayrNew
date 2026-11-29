import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { ApiResponseModel } from '../../../Models/shared/ErrorResponseModel';

export interface RevenueInput {
  transactionDate: string;
  totalValue: number | null;
  expensesTypeId: number | null;
  donationMethodId: number | null;
  details: string | null;
  version?: string;
}

export interface Revenue extends RevenueInput {
  id: number;
  typeName: string;
  donationMethodId: number;
}

@Injectable({ providedIn: 'root' })
export class AccountingRevenueService {
  private readonly http = inject(HttpClient);
  private url(expenses: boolean) {
    return environment.apiUrl + (expenses ? 'AccountingExpenses' : 'AccountingRevenues');
  }

  types(expenses: boolean) {
    return this.http.get<{ id: number; name: string }[]>(this.url(expenses) + '/types');
  }

  list(expenses: boolean, params: Record<string, string | number>) {
    return this.http.get<ApiResponseModel<Revenue[]>>(this.url(expenses), { params });
  }

  save(expenses: boolean, id: number | undefined, input: RevenueInput) {
    return id === undefined
      ? this.http.post<ApiResponseModel<number>>(this.url(expenses), input)
      : this.http.put<ApiResponseModel<number>>(this.url(expenses) + '/' + id, input);
  }
}
