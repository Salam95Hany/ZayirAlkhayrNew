import { CommonModule, formatDate } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subscription, finalize } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { RoleCheckerDirective } from '../../../Directives/role-checker.directive';
import { DonationMethodPipe } from '../../../Pipes/donation-method.pipe';
import { ZaPaginationComponent } from '../../../Shared/za-pagination/za-pagination.component';
import { AdminHeaderComponent } from '../shared/admin-header/admin-header.component';
import { AdminBreadcrumbComponent } from '../shared/admin-breadcrumb/admin-breadcrumb.component';
import { AccountingRevenueService, Revenue, RevenueInput } from './accounting-revenue.service';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, DonationMethodPipe, RoleCheckerDirective,
    ZaPaginationComponent, AdminHeaderComponent, AdminBreadcrumbComponent],
  templateUrl: './revenues.component.html',
  styleUrl: './accounting.component.css'
})
export class RevenuesComponent implements OnInit {
  private readonly api = inject(AccountingRevenueService);
  private readonly toast = inject(ToastrService);
  private readonly destroy = inject(DestroyRef);
  private request?: Subscription;
  readonly pageKey = inject(ActivatedRoute).snapshot.data['pageKey'];
  readonly expenses = this.pageKey === 'Accounting_Expenses';
  readonly title = this.expenses ? 'المصروفات' : 'الإيرادات';
  readonly item = this.expenses ? 'المصروف' : 'الإيراد';
  readonly addLabel = this.expenses ? 'إضافة مصروف' : 'إضافة إيراد';
  readonly breadcrumbs = [{ label: 'إدارة الحسابات', route: '/admin/accounting' }, this.title];
  readonly methods = [1, 2, 3];
  types: { id: number; name: string }[] = [];
  rows: Revenue[] = [];
  page = 1;
  total = 0;
  from = '';
  to = '';
  typeId: number | null = null;
  paymentMethodId: number | null = null;
  private applied: Record<string, string | number> = {};
  draft?: RevenueInput;
  editingId?: number;
  busy = false;
  saving = false;
  loadError = '';

  ngOnInit() {
    this.api.types(this.expenses).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: types => this.types = types,
      error: () => this.toast.error(`تعذر تحميل أنواع ${this.title}.`)
    });
    this.load(1);
  }

  apply() {
    if (this.from && this.to && this.from > this.to) {
      this.toast.error('تاريخ البداية بعد تاريخ النهاية.');
      return;
    }
    this.applied = {};
    if (this.from) this.applied['from'] = this.from;
    if (this.to) this.applied['to'] = this.to;
    if (this.expenses && this.paymentMethodId) this.applied['paymentMethodId'] = this.paymentMethodId;
    if (this.typeId) this.applied['typeId'] = this.typeId;
    this.load(1);
  }

  load(page: number) {
    this.request?.unsubscribe();
    this.page = page;
    this.busy = true;
    this.loadError = '';
    this.request = this.api.list(this.expenses, { ...this.applied, page }).pipe(takeUntilDestroyed(this.destroy),
      finalize(() => this.busy = false)).subscribe({
      next: result => {
        if (!result.isSuccess) { this.loadError = result.message; return; }
        this.rows = result.results;
        this.total = result.totalCount;
      },
      error: () => this.loadError = `تعذر تحميل ${this.title}.`
    });
  }

  open(row?: Revenue) {
    this.editingId = row?.id;
    this.draft = row ? {
      transactionDate: row.transactionDate.slice(0, 10), expensesTypeId: row.expensesTypeId,
      totalValue: row.totalValue, donationMethodId: row.donationMethodId, details: row.details, version: row.version
    } : {
      transactionDate: formatDate(new Date(), 'yyyy-MM-dd', 'en-US'),
      expensesTypeId: null, totalValue: null, donationMethodId: null, details: ''
    };
  }

  save() {
    if (this.saving || !this.draft) return;
    this.saving = true;
    this.api.save(this.expenses, this.editingId, this.draft).pipe(takeUntilDestroyed(this.destroy),
      finalize(() => this.saving = false)).subscribe({
      next: result => {
        if (!result.isSuccess) { this.toast.error(result.message); return; }
        this.toast.success(result.message);
        this.draft = undefined;
        this.load(this.editingId ? this.page : 1);
      },
      error: () => this.toast.error(`تعذر حفظ ${this.item}. تحقق من البيانات والصلاحيات.`)
    });
  }
}
