import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../Auth/auth.service';
import { MenueService, MenuType } from '../../../Services/shared/menue.service';
import { FinancialAnalysisComponent } from '../School/Students/manage-account/financial-analysis/financial-analysis.component';

@Component({
  standalone: true,
  imports: [RouterLink, FinancialAnalysisComponent],
  styleUrl: './accounting.component.css',
  template: `
    <app-financial-analysis heading="حسابات بشائر القرآن" pageKey="Accounting_School" [titles]="breadcrumbs">
      @if (links.length) {
        <nav class="panel" aria-label="شاشات المدرسة">
          <h2>شاشات المدرسة</h2>
          <div class="actions">
            @for (link of links; track link.route) {
              <a class="btn btn-outline-primary" [routerLink]="link.route">{{ link.displayName }}</a>
            }
          </div>
        </nav>
      }
    </app-financial-analysis>`
})
export class SchoolAccountsComponent {
  private readonly auth = inject(AuthService);
  private readonly menu = inject(MenueService);
  readonly breadcrumbs = [{ label: 'إدارة الحسابات', route: '/admin/accounting' }, 'حسابات بشائر القرآن'];
  private readonly pages = ['student-fees', 'receiving-payment', 'payment-logs', 'debts', 'school-expenses', 'withdrawals'];
  readonly links = this.auth.hasPageAccess('School')
    ? this.menu.getMenuById(MenuType.School).subMenus.flatMap(group => group.subMenus ?? [])
        .filter(link => this.pages.includes(link.menuItem) && this.auth.hasPageAccess(link.pageKey))
    : [];
}
