using ZayirAlkhayr.Entities.Contracts.DTOs.Accounting;

namespace ZayirAlkhayr.Interfaces.Accounting;

public interface IAccountingLedgerService
{
    Task<bool> CanView(CancellationToken ct);
    Task<LedgerSummary> GetSummary(LedgerFilter filter, CancellationToken ct);
    Task<LedgerPage> GetPage(LedgerFilter filter, CancellationToken ct);
    Task<LedgerEntry?> GetEntry(string origin, int id, CancellationToken ct);
}
