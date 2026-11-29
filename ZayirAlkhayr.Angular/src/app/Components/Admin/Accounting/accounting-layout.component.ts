import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MenueService, MenuType } from '../../../Services/shared/menue.service';
import { AdminHeaderComponent } from '../shared/admin-header/admin-header.component';
import { AdminSideMenuComponent } from '../shared/admin-side-menu/admin-side-menu.component';

@Component({
  standalone: true,
  imports: [AdminHeaderComponent, AdminSideMenuComponent, RouterOutlet],
  templateUrl: '../School/school-layout.component.html',
  styleUrl: '../School/school-layout.component.css'
})
export class AccountingLayoutComponent {
  private readonly menus = inject(MenueService);
  readonly menuItem = this.menus.filterMenusByUserPermissions(structuredClone(this.menus.getMenuById(MenuType.Accounting)));
}
