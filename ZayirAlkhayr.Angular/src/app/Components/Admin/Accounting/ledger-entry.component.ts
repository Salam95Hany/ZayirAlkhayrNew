import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';
import { AdminBreadcrumbComponent } from '../shared/admin-breadcrumb/admin-breadcrumb.component';
import { DonationMethodPipe } from '../../../Pipes/donation-method.pipe';
import { AccountingLedgerService } from './accounting-ledger.service';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink, DonationMethodPipe, AdminBreadcrumbComponent],
  styleUrl: './accounting.component.css',
  template: `
    <div dir="rtl" class="accounting">
      <app-admin-breadcrumb [TitleList]="breadcrumbs"></app-admin-breadcrumb>
      <header class="section-head"><div class="hero-title"><i class="fa-solid fa-receipt"></i><h1>تفاصيل العملية</h1></div>
        <a routerLink="/admin/accounting/ledger" class="btn btn-outline-primary">سجل الحركات</a></header>
      @if (state | async; as result) {
        @if (result.entry; as row) {
          <section class="panel"><h2>{{ origins[row.origin] }} · {{ row.incoming ? 'قبض' : 'صرف' }} #{{ row.id }}</h2>
            <dl class="row">
              <dt class="col-5">تاريخ الحركة</dt><dd class="col-7">{{ (row.date | date:'yyyy/MM/dd') || '—' }}</dd>
              <dt class="col-5">المبلغ</dt><dd class="col-7 amount">{{ row.amount | number:'1.2-2' }} ج.م</dd>
              <dt class="col-5">طريقة الدفع</dt><dd class="col-7">{{ ((row.method || 0) | donationMethod) || 'غير محددة' }}</dd>
              <dt class="col-5">البند</dt><dd class="col-7">{{ row.category || '—' }}</dd>
              @if (row.party) { <dt class="col-5">صاحب العملية</dt><dd class="col-7">{{ row.party }}</dd> }
              @if (row.reference) { <dt class="col-5">المرجع</dt><dd class="col-7">{{ row.reference }}</dd> }
              @if (row.details) { <dt class="col-5">البيان</dt><dd class="col-7">{{ row.details }}</dd> }
            </dl></section>
        } @else { <p role="alert">{{ result.error }}</p> }
      } @else { <p role="status">جارٍ تحميل العملية…</p> }
    </div>`
})
export class LedgerEntryComponent {
  private readonly api = inject(AccountingLedgerService);
  readonly breadcrumbs = [{ label: 'إدارة الحسابات', route: '/admin/accounting' },
    { label: 'سجل الحركات المالية', route: '/admin/accounting/ledger' }, 'تفاصيل العملية'];
  readonly origins = { institution:'زائر الخير', other:'الحسابات الأخرى', expense:'مصروف المدرسة', payment:'دفعة طالب', settlement:'تسوية انسحاب' };
  readonly state = inject(ActivatedRoute).paramMap.pipe(switchMap(p =>
    this.api.getEntry(p.get('origin')!, p.get('id')!).pipe(
      map(entry => ({ entry, error: '' })),
      catchError(err => of({ entry: null, error: err.status === 404 ? 'العملية غير موجودة في السجل.' : 'تعذر تحميل تفاصيل العملية.' }))
    )));
}
