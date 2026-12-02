using Microsoft.EntityFrameworkCore;
using ZayirAlkhayr.Entities.Common;
using ZayirAlkhayr.Entities.Contracts.DTOs.Accounting;
using ZayirAlkhayr.Entities.Models;
using ZayirAlkhayr.Entities.Models.School;
using ZayirAlkhayr.Interfaces.Accounting;
using ZayirAlkhayr.Interfaces.Auth;

namespace ZayirAlkhayr.Services.Accounting;

public class AccountingLedgerService(ZADbContext db, ICurrentUserService user) : IAccountingLedgerService
{
    public async Task<bool> CanView(CancellationToken ct)
    {
        var keys = await (from p in db.PagePermission
                          join r in db.Roles on p.ApplicationId equals r.Id
                          where p.UserId == user.UserId && (r.Name == "Accounting" || r.Name == "Accounting_Ledger" || r.Name == "SupperAdmin")
                          select r.Name).ToListAsync(ct);
        return keys.Contains("SupperAdmin") || (keys.Contains("Accounting") && keys.Contains("Accounting_Ledger"));
    }

    private IQueryable<LedgerEntry> Entries()
    {
        var institution = from t in db.FinancialTransactions
                          join d in db.BeneFactors on t.BeneFactorId equals d.Id into donors
                          from d in donors.DefaultIfEmpty()
                          join b in db.BeneFactorTypes on t.BeneFactorTypeId equals b.Id into categories
                          from b in categories.DefaultIfEmpty()
                          where t.TransactionType == "Income" || t.TransactionType == "Expenses"
                          select new LedgerEntry {
                              Source = "institution", Origin = "institution", Id = t.Id, Date = t.InsertDate,
                              Incoming = t.TransactionType == "Income", Amount = (decimal)t.TotalValue,
                              Party = t.BeneFactorId == 0 ? "فاعل خير" : d.FullName, Category = b.Name,
                              Reference = null, Details = t.Details, Method = (int?)t.DonationMethodId
                          };
        var other = db.AccountingTransactions.Where(t => t.TransactionType == "Income" || t.TransactionType == "Expenses")
            .Select(t => new LedgerEntry {
                Source = "other", Origin = "other", Id = t.Id, Date = t.TransactionDate,
                Incoming = t.TransactionType == "Income", Amount = t.TotalValue, Party = null,
                Category = t.ExpensesType.Name, Reference = null, Details = t.Details, Method = t.DonationMethodId
            });
        var expenses = db.Expenses.Select(t => new LedgerEntry {
            Source = "school", Origin = "expense", Id = t.Id, Date = t.ExpensesDate,
            Incoming = false, Amount = (decimal)t.TotalValue, Party = null, Category = t.ExpensesType!.Name,
            Reference = null, Details = t.Details, Method = t.DonationMethodId
        });
        var payments = db.StudentPayments.Where(p => !p.IsCancelled).Select(p => new LedgerEntry {
            Source = "school", Origin = "payment", Id = p.Id, Date = p.PaymentDate,
            Incoming = true, Amount = (decimal)p.Amount, Party = p.StudentFee!.StudentEnrollment!.Student.StudentName,
            Category = p.StudentFee.FeeType!.Name, Reference = p.ReceiptNumber, Details = p.Note,
            Method = p.PaymentMethod == PaymentMethod.Cash ? 3 : p.PaymentMethod == PaymentMethod.VodafoneCash ? 1 :
                p.PaymentMethod == PaymentMethod.InstaPay ? 2 : (int?)null
        });
        var settlements = db.StudentWithdrawals.Where(w => w.Status == SettlementStatus.Paid && w.Balance != 0)
            .Select(w => new LedgerEntry {
                Source = "school", Origin = "settlement", Id = w.Id, Date = w.UpdateDate,
                Incoming = w.Balance < 0, Amount = w.Balance < 0 ? -w.Balance : w.Balance,
                Party = w.StudentEnrollment.Student.StudentName, Category = w.Balance < 0 ? "تحصيل تسوية انسحاب" : "رد مبلغ انسحاب",
                Reference = w.StudentEnrollment.Student.Code, Details = null,
                Method = w.SettlementMethod == PaymentMethod.Cash ? 3 : w.SettlementMethod == PaymentMethod.VodafoneCash ? 1 :
                    w.SettlementMethod == PaymentMethod.InstaPay ? 2 : (int?)null
            });
        return institution.Concat(other).Concat(expenses).Concat(payments).Concat(settlements);
    }

    public Task<LedgerEntry?> GetEntry(string origin, int id, CancellationToken ct) =>
        Entries().SingleOrDefaultAsync(e => e.Origin == origin && e.Id == id, ct);

    private IQueryable<LedgerEntry> FilteredEntries(LedgerFilter filter)
    {
        var q = Entries();
        if (filter.Source != null) q = q.Where(e => e.Source == filter.Source);
        if (filter.Kind != null) q = q.Where(e => e.Incoming == (filter.Kind == "Income"));
        if (filter.Method.HasValue) q = q.Where(e => e.Method == filter.Method);
        if (filter.From.HasValue) q = q.Where(e => e.Date >= filter.From.Value.Date);
        if (filter.To.HasValue)
        {
            if (filter.To.Value.Date == DateTime.MaxValue.Date) q = q.Where(e => e.Date.HasValue);
            else {
                var until = filter.To.Value.Date.AddDays(1);
                q = q.Where(e => e.Date < until);
            }
        }
        var term = filter.Search?.Trim();
        if (!string.IsNullOrEmpty(term))
            q = q.Where(e => e.Party!.Contains(term) || e.Category!.Contains(term) || e.Reference!.Contains(term) || e.Details!.Contains(term));
        return q;
    }

    public async Task<LedgerSummary> GetSummary(LedgerFilter filter, CancellationToken ct)
    {
        var totals = await FilteredEntries(filter).GroupBy(e => e.Source)
            .Select(g => new { Source = g.Key, Income = g.Sum(e => e.Incoming ? e.Amount : 0m),
                Expenses = g.Sum(e => e.Incoming ? 0m : e.Amount) }).ToDictionaryAsync(s => s.Source, ct);
        var sources = new[] { "institution", "school", "other" }.Select(source =>
            totals.TryGetValue(source, out var row) ? new SourceBalance(source, row.Income, row.Expenses)
                : new SourceBalance(source, 0m, 0m)).ToList();
        return new LedgerSummary(sources);
    }

    public async Task<LedgerPage> GetPage(LedgerFilter filter, CancellationToken ct)
    {
        var q = FilteredEntries(filter);
        var totals = await q.GroupBy(e => e.Incoming).Select(g => new { Incoming = g.Key,
            Amount = g.Sum(e => e.Amount), Count = g.Count() }).ToListAsync(ct);
        var rows = await q.OrderByDescending(e => e.Date).ThenBy(e => e.Origin).ThenByDescending(e => e.Id)
            .Skip((filter.Page - 1) * 20).Take(20).ToListAsync(ct);
        return new LedgerPage(totals.Sum(g => g.Count), totals.Where(g => g.Incoming).Sum(g => g.Amount),
            totals.Where(g => !g.Incoming).Sum(g => g.Amount), rows);
    }
}
