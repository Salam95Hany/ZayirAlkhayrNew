using ZayirAlkhayr.Interfaces.Accounting;

namespace ZayirAlkhayr.Controllers.Accounting;

public class AccountingExpensesController(IAccountingExpenseService service) : AccountingRevenuesController(service)
{
}
