import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize, Subscription } from 'rxjs';
import { AuthService } from '../../../Auth/auth.service';
import { DonationMethodPipe } from '../../../Pipes/donation-method.pipe';
import { ZaPaginationComponent } from '../../../Shared/za-pagination/za-pagination.component';
import { AdminBreadcrumbComponent } from '../shared/admin-breadcrumb/admin-breadcrumb.component';
import { AdminHeaderComponent } from '../shared/admin-header/admin-header.component';
import { InstitutionAccounts, InstitutionAccountsService } from './institution-accounts.service';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, DonationMethodPipe, ZaPaginationComponent,
    AdminHeaderComponent, AdminBreadcrumbComponent],
  templateUrl: './institution-accounts.component.html',
  styleUrl: './accounting.component.css'
})
export class InstitutionAccountsComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly api = inject(InstitutionAccountsService);
  private readonly destroy = inject(DestroyRef);
  private request?: Subscription;
  private applied: Record<string, number | string> = {};
  readonly breadcrumbs = [{ label: 'إدارة الحسابات', route: '/admin/accounting' }, 'حسابات زائر الخير'];
  readonly canOpenIncome = this.auth.hasPageAccess('ZAInstitution') && this.auth.hasPageAccess('ZAInstitution_AccountImportMoney');
  readonly canOpenExpenses = this.auth.hasPageAccess('ZAInstitution') && this.auth.hasPageAccess('ZAInstitution_AccountExportMoney');
  from = '';
  to = '';
  search = '';
  kind = '';
  method: number | null = null;
  page = 1;
  busy = false;
  error = '';
  dateError = '';
  result?: InstitutionAccounts;

  ngOnInit() { this.load(1); }

  apply() {
    this.dateError = this.from && this.to && this.from > this.to ? 'تاريخ البداية بعد تاريخ النهاية.' : '';
    if (this.dateError) return;
    this.applied = {};
    if (this.from) this.applied['from'] = this.from;
    if (this.to) this.applied['to'] = this.to;
    if (this.kind) this.applied['kind'] = this.kind;
    if (this.method) this.applied['method'] = this.method;
    if (this.search.trim()) this.applied['search'] = this.search.trim();
    this.load(1);
  }

  load(page: number) {
    this.request?.unsubscribe();
    this.page = page;
    this.busy = true;
    this.error = '';
    this.request = this.api.getPage({ ...this.applied, page }).pipe(
      takeUntilDestroyed(this.destroy), finalize(() => this.busy = false)
    ).subscribe({
      next: result => this.result = result,
      error: () => this.error = 'تعذر تحميل حسابات زائر الخير.'
    });
  }
}
