using ZayirAlkhayr.Entities.Contracts.DTOs.Accounting;

namespace ZayirAlkhayr.Interfaces.Accounting;

public interface IInstitutionAccountsService
{
    Task<bool> CanView(CancellationToken ct);
    Task<InstitutionAccountsDto> GetPage(InstitutionAccountsFilter filter, CancellationToken ct);
}
