import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../Auth/auth.service';
import { AdminHeaderComponent } from '../shared/admin-header/admin-header.component';
import { AdminBreadcrumbComponent } from '../shared/admin-breadcrumb/admin-breadcrumb.component';

@Component({
  standalone: true,
  imports: [RouterLink, AdminHeaderComponent, AdminBreadcrumbComponent],
  styleUrl: './accounting.component.css',
  template: `
    <app-admin-header></app-admin-header>
    <main dir="rtl" class="accounting">
      <app-admin-breadcrumb [TitleList]="['إدارة الحسابات']"></app-admin-breadcrumb>
      <h1>إدارة الحسابات</h1>
      @if (auth.hasPageAccess('Accounting_Revenues')) {
        <a class="panel entry" routerLink="revenues">
          <i class="fa-solid fa-wallet" aria-hidden="true"></i>
          <span><strong>الإيرادات</strong><small>تسجيل ومراجعة إيرادات الحسابات الأخرى</small></span>
          <i class="fa-solid fa-arrow-left" aria-hidden="true"></i>
        </a>
      }
      @if (auth.hasPageAccess('Accounting_Expenses')) {
        <a class="panel entry" routerLink="expenses">
          <i class="fa-solid fa-money-bill-transfer" aria-hidden="true"></i>
          <span><strong>المصروفات</strong><small>تسجيل ومراجعة مصروفات الحسابات الأخرى</small></span>
          <i class="fa-solid fa-arrow-left" aria-hidden="true"></i>
        </a>
      }
      @if (auth.hasPageAccess('Accounting_Institution')) {
        <a class="panel entry" routerLink="institution">
          <i class="fa-solid fa-hand-holding-heart" aria-hidden="true"></i>
          <span><strong>حسابات زائر الخير</strong><small>مقبوضات المؤسسة ومصروفاتها وصافي الحركة</small></span>
          <i class="fa-solid fa-arrow-left" aria-hidden="true"></i>
        </a>
      }
      @if (!auth.hasPageAccess('Accounting_Institution') && !auth.hasPageAccess('Accounting_Revenues') && !auth.hasPageAccess('Accounting_Expenses')) {
        <p class="panel">لا توجد صفحات حسابات متاحة لهذا المستخدم.</p>
      }
    </main>`
})
export class AccountingHomeComponent {
  readonly auth = inject(AuthService);
}
