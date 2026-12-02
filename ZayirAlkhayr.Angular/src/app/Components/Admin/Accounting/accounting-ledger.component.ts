import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, Subscription } from 'rxjs';
import { DonationMethodPipe } from '../../../Pipes/donation-method.pipe';
import { ZaPaginationComponent } from '../../../Shared/za-pagination/za-pagination.component';
import { AdminBreadcrumbComponent } from '../shared/admin-breadcrumb/admin-breadcrumb.component';
import { LedgerPage, AccountingLedgerService } from './accounting-ledger.service';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, DonationMethodPipe, ZaPaginationComponent,
    AdminBreadcrumbComponent],
  templateUrl: './accounting-ledger.component.html',
  styleUrl: './accounting.component.css'
})
export class AccountingLedgerComponent implements OnInit {
  private readonly api = inject(AccountingLedgerService);
  private readonly destroy = inject(DestroyRef);
  private request?: Subscription;
  private applied: Record<string, number | string> = {};
  readonly breadcrumbs = [{ label: 'إدارة الحسابات', route: '/admin/accounting' }, 'سجل الحركات المالية'];
  readonly sources = { school: 'بشائر القرآن', institution: 'زائر الخير', other: 'الحسابات الأخرى' };
  source = '';
  from = '';
  to = '';
  search = '';
  kind = '';
  method: number | null = null;
  page = 1;
  busy = false;
  error = '';
  dateError = '';
  result?: LedgerPage;

  private readonly route = inject(ActivatedRoute);

  ngOnInit() {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroy)).subscribe(params => {
      this.from = params.get('from') || '';
      this.to = params.get('to') || '';
      this.source = params.get('source') || '';
      this.kind = params.get('kind') || '';
      this.apply();
    });
  }

  apply() {
    this.dateError = this.from && this.to && this.from > this.to ? 'تاريخ البداية بعد تاريخ النهاية.' : '';
    if (this.dateError) return;
    this.applied = {};
    if (this.source) this.applied['source'] = this.source;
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
      error: () => this.error = 'تعذر تحميل سجل الحركات المالية.'
    });
  }
}
