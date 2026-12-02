import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../Auth/auth.service';
import { MenueService, MenuType } from '../../../Services/shared/menue.service';
import { AdminBreadcrumbComponent } from '../shared/admin-breadcrumb/admin-breadcrumb.component';

import { AccountingDashboardComponent } from './accounting-dashboard.component';

@Component({
  standalone: true,
  imports: [AccountingDashboardComponent, RouterLink, AdminBreadcrumbComponent],
  templateUrl: './accounting-home.component.html',
  styleUrl: '../School/school-home/school-home.component.css'
})
export class AccountingHomeComponent {
  private readonly auth = inject(AuthService);
  readonly canViewLedger = this.auth.hasPageAccess('Accounting_Ledger');
  readonly pages = inject(MenueService).getMenuById(MenuType.Accounting).subMenus
    .filter(page => this.auth.hasPageAccess(page.pageKey));
}
