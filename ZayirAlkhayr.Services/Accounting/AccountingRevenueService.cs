using Microsoft.EntityFrameworkCore;
using ZayirAlkhayr.Entities.Common;
using ZayirAlkhayr.Entities.Contracts.DTOs.Accounting;
using ZayirAlkhayr.Entities.Models;
using ZayirAlkhayr.Entities.Models.Accounting;
using ZayirAlkhayr.Interfaces.Accounting;
using ZayirAlkhayr.Interfaces.Auth;
using ZayirAlkhayr.Services.Common;

namespace ZayirAlkhayr.Services.Accounting;

public class AccountingRevenueService(ZADbContext db, ICurrentUserService user) : IAccountingRevenueService
{
    protected virtual string TransactionType => "Income";
    protected virtual string PageKey => "Accounting_Revenues";
    protected virtual string ItemName => "الإيراد";

    public Task<bool> CanAccess(bool add, bool edit, CancellationToken ct) =>
        (from permission in db.PagePermission
         join role in db.Roles on permission.ApplicationId equals role.Id
         where permission.UserId == user.UserId &&
             (role.Name == "SupperAdmin" || (role.Name == PageKey &&
                 (!add || permission.CanAdd) && (!edit || permission.CanEdit) &&
                 db.PagePermission.Any(p => p.UserId == permission.UserId &&
                     db.Roles.Any(r => r.Id == p.ApplicationId && r.Name == "Accounting"))))
         select permission.PagePermissionId).AnyAsync(ct);

    public Task<List<RevenueTypeDto>> GetTypes(CancellationToken ct) =>
        db.ExpensesTypes.OrderBy(t => t.Name).ThenBy(t => t.Id)
            .Select(t => new RevenueTypeDto(t.Id, t.Name)).ToListAsync(ct);

    public async Task<ApiResponseModel<List<RevenueDto>>> GetPage(RevenueFilter filter, CancellationToken ct)
    {
        if (filter.From?.Date > filter.To?.Date)
            return ApiResponseModel<List<RevenueDto>>.Failure(new Error("تاريخ البداية بعد تاريخ النهاية."));
        var rows = db.AccountingTransactions.AsNoTracking().Where(t => t.TransactionType == TransactionType);
        if (filter.From.HasValue) rows = rows.Where(t => t.TransactionDate >= filter.From.Value.Date);
        if (filter.To.HasValue) rows = rows.Where(t => t.TransactionDate <= filter.To.Value.Date);
        if (filter.TypeId.HasValue) rows = rows.Where(t => t.ExpensesTypeId == filter.TypeId);
        if (filter.PaymentMethodId.HasValue) rows = rows.Where(t => t.DonationMethodId == filter.PaymentMethodId);
        var count = await rows.CountAsync(ct);
        var page = await rows.OrderByDescending(t => t.TransactionDate).ThenByDescending(t => t.Id)
            .Skip((filter.Page - 1) * 20).Take(20)
            .Select(t => new RevenueDto(t.Id, t.TotalValue, t.TransactionDate, t.ExpensesTypeId,
                t.ExpensesType.Name, t.DonationMethodId, t.Details, t.Version)).ToListAsync(ct);
        return ApiResponseModel<List<RevenueDto>>.Success(Error.None, page, count);
    }

    public async Task<ApiResponseModel<int>> Save(int? id, RevenueInput input, CancellationToken ct)
    {
        if (decimal.Round(input.TotalValue, 2) != input.TotalValue)
            return ApiResponseModel<int>.Failure(new Error("أدخل المبلغ بمنزلتين عشريتين على الأكثر."));
        if (!await db.ExpensesTypes.AnyAsync(t => t.Id == input.ExpensesTypeId, ct))
            return ApiResponseModel<int>.Failure(new Error($"نوع {ItemName} غير موجود."));

        AccountingTransaction transaction;
        var now = DateTime.UtcNow.EgyptNow();
        if (id.HasValue)
        {
            var existing = await db.AccountingTransactions.SingleOrDefaultAsync(t => t.Id == id && t.TransactionType == TransactionType, ct);
            if (existing == null) return ApiResponseModel<int>.Failure(new Error($"{ItemName} غير موجود."));
            if (input.Version?.Length != 8 || !existing.Version.SequenceEqual(input.Version))
                return ApiResponseModel<int>.Failure(new Error($"تم تحديث {ItemName}. أعد تحميله قبل التعديل."));
            transaction = existing;
            transaction.UpdateUser = user.UserId;
            transaction.UpdateDate = now;
        }
        else
        {
            transaction = new AccountingTransaction { TransactionType = this.TransactionType, InsertUser = user.UserId, InsertDate = now };
            db.AccountingTransactions.Add(transaction);
        }
        transaction.TransactionDate = input.TransactionDate!.Value.Date;
        transaction.TotalValue = input.TotalValue;
        transaction.ExpensesTypeId = input.ExpensesTypeId;
        transaction.DonationMethodId = input.DonationMethodId;
        transaction.Details = input.Details?.Trim();
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateConcurrencyException)
        {
            return ApiResponseModel<int>.Failure(new Error($"تم تحديث {ItemName}. أعد تحميله قبل التعديل."));
        }
        return ApiResponseModel<int>.Success(new Error($"تم حفظ {ItemName}."), transaction.Id);
    }
}
