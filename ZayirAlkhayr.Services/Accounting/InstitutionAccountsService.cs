using Microsoft.EntityFrameworkCore;
using ZayirAlkhayr.Entities.Contracts.DTOs.Accounting;
using ZayirAlkhayr.Entities.Models;
using ZayirAlkhayr.Interfaces.Accounting;
using ZayirAlkhayr.Interfaces.Auth;

namespace ZayirAlkhayr.Services.Accounting;

public class InstitutionAccountsService(ZADbContext db, ICurrentUserService user) : IInstitutionAccountsService
{
    public async Task<bool> CanView(CancellationToken ct)
    {
        var keys = await (from p in db.PagePermission
                          join r in db.Roles on p.ApplicationId equals r.Id
                          where p.UserId == user.UserId && (r.Name == "Accounting" ||
                              r.Name == "Accounting_Institution" || r.Name == "SupperAdmin")
                          select r.Name).ToListAsync(ct);
        return keys.Contains("SupperAdmin") || (keys.Contains("Accounting") && keys.Contains("Accounting_Institution"));
    }

    public async Task<InstitutionAccountsDto> GetPage(InstitutionAccountsFilter filter, CancellationToken ct)
    {
        var movements = db.FinancialTransactions.AsNoTracking()
            .Where(t => t.TransactionType == "Income" || t.TransactionType == "Expenses");
        if (filter.From.HasValue) movements = movements.Where(t => t.InsertDate >= filter.From.Value.Date);
        if (filter.To.HasValue)
        {
            var end = filter.To.Value.Date;
            if (end == DateTime.MaxValue.Date) movements = movements.Where(t => t.InsertDate.HasValue);
            else
            {
                var until = end.AddDays(1);
                movements = movements.Where(t => t.InsertDate < until);
            }
        }
        if (filter.Method.HasValue) movements = movements.Where(t => t.DonationMethodId == filter.Method);
        if (filter.Kind != null) movements = movements.Where(t => t.TransactionType == filter.Kind);

        var query = from t in movements
                    join donor in db.BeneFactors on t.BeneFactorId equals donor.Id into donors
                    from donor in donors.DefaultIfEmpty()
                    join category in db.BeneFactorTypes on t.BeneFactorTypeId equals category.Id into categories
                    from category in categories.DefaultIfEmpty()
                    select new { t.Id, Kind = t.TransactionType == "Income" ? "Income" : "Expenses", Date = t.InsertDate,
                        Party = t.BeneFactorId == 0 ? "فاعل خير" : donor.FullName,
                        Category = category.Name, Method = (int?)t.DonationMethodId,
                        Amount = t.TotalValue, t.Details };
        var text = filter.Search?.Trim();
        if (!string.IsNullOrEmpty(text))
            query = query.Where(t => t.Party.Contains(text) || t.Category.Contains(text));

        var totals = await query.GroupBy(t => t.Kind)
            .Select(g => new { Kind = g.Key, Amount = g.Sum(t => t.Amount), Count = g.Count() }).ToListAsync(ct);
        var rows = await query.OrderByDescending(t => t.Date).ThenByDescending(t => t.Id)
            .Skip((filter.Page - 1) * 20).Take(20)
            .Select(t => new InstitutionMovementDto(t.Id, t.Kind, t.Date, t.Party, t.Category,
                t.Method, t.Amount, t.Details)).ToListAsync(ct);
        return new InstitutionAccountsDto(totals.FirstOrDefault(t => t.Kind == "Income")?.Amount ?? 0,
            totals.FirstOrDefault(t => t.Kind == "Expenses")?.Amount ?? 0, totals.Sum(t => t.Count), rows);
    }
}
