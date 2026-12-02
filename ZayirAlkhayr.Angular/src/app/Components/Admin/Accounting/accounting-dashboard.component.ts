import { DecimalPipe } from '@angular/common';
import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize, Subscription } from 'rxjs';
import { AccountingLedgerService, LedgerSummary } from './accounting-ledger.service';

@Component({
  selector: 'app-accounting-dashboard',
  standalone: true,
  imports: [DecimalPipe, FormsModule, RouterLink],
  templateUrl: './accounting-dashboard.component.html',
  styleUrls: ['./accounting.component.css', './accounting-dashboard.component.css']
})
export class AccountingDashboardComponent implements OnInit {
  private readonly api = inject(AccountingLedgerService);
  private readonly destroy = inject(DestroyRef);
  private request?: Subscription;
  readonly names = { institution: 'زائر الخير', school: 'بشائر القرآن', other: 'الحسابات الأخرى' };
  readonly cards = [
    { field: 'income', title: 'إجمالي المقبوضات', kind: 'Income', icon: 'fa-arrow-down', color: 'income' },
    { field: 'expenses', title: 'إجمالي المدفوعات', kind: 'Expenses', icon: 'fa-arrow-up', color: 'expense' },
    { field: 'net', title: 'صافي الحركة', kind: null, icon: 'fa-scale-balanced', color: 'net' }
  ] as const;
  to = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Cairo' }).format(new Date());
  from = this.to.slice(0, 8) + '01';
  period: Record<string, string> = {};
  summary?: LedgerSummary;
  busy = false;
  failed = false;
  invalid = false;

  ngOnInit() { this.apply(); }

  apply() {
    this.invalid = !!(this.from && this.to && this.from > this.to);
    if (this.invalid) return;
    this.period = {};
    if (this.from) this.period['from'] = this.from;
    if (this.to) this.period['to'] = this.to;
    this.load();
  }

  load() {
    this.request?.unsubscribe();
    this.busy = true;
    this.failed = false;
    this.request = this.api.getSummary(this.period).pipe(
      takeUntilDestroyed(this.destroy), finalize(() => this.busy = false)
    ).subscribe({
      next: summary => this.summary = summary,
      error: () => this.failed = true
    });
  }

  filters(source: string | null, kind: string | null) {
    return { ...this.period, source, kind };
  }
}
