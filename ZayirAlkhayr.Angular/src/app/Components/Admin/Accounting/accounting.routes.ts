import { Routes } from '@angular/router';
import { authGuard } from '../../../Auth/auth.guard';
import { AccountingHomeComponent } from './accounting-home.component';

export const AccountingRoutes: Routes = [
  {
    path: 'ledger/:origin/:id',
    canActivate: [authGuard],
    data: { pageKey: 'Accounting_Ledger' },
    loadComponent: () => import('./ledger-entry.component').then(m => m.LedgerEntryComponent)
  },
  {
    path: 'ledger',
    canActivate: [authGuard],
    data: { pageKey: 'Accounting_Ledger' },
    loadComponent: () => import('./accounting-ledger.component').then(m => m.AccountingLedgerComponent)
  },
  {
    path: 'institution',
    canActivate: [authGuard],
    data: { pageKey: 'Accounting_Institution' },
    loadComponent: () => import('./institution-accounts.component').then(m => m.InstitutionAccountsComponent)
  },
  {
    path: 'school',
    canActivate: [authGuard],
    data: { pageKey: 'Accounting_School' },
    loadComponent: () => import('./school-accounts.component').then(m => m.SchoolAccountsComponent)
  },
  { path: '', pathMatch: 'full', component: AccountingHomeComponent },
  {
    path: 'revenues',
    canActivate: [authGuard],
    data: { pageKey: 'Accounting_Revenues' },
    loadComponent: () => import('./revenues.component').then(m => m.RevenuesComponent)
  },
  {
    path: 'expenses',
    canActivate: [authGuard],
    data: { pageKey: 'Accounting_Expenses' },
    loadComponent: () => import('./revenues.component').then(m => m.RevenuesComponent)
  }
];
