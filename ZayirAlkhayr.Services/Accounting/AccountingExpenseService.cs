using ZayirAlkhayr.Interfaces.Accounting;
using ZayirAlkhayr.Entities.Models;
using ZayirAlkhayr.Interfaces.Auth;

namespace ZayirAlkhayr.Services.Accounting;

public sealed class AccountingExpenseService(ZADbContext db, ICurrentUserService user) : AccountingRevenueService(db, user), IAccountingExpenseService
{
    protected override string TransactionType => "Expenses";
    protected override string PageKey => "Accounting_Expenses";
    protected override string ItemName => "المصروف";
}
