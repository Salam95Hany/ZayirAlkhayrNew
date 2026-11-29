using ZayirAlkhayr.Entities.Common;
using ZayirAlkhayr.Entities.Contracts.DTOs.Accounting;

namespace ZayirAlkhayr.Interfaces.Accounting;

public interface IAccountingRevenueService
{
    Task<bool> CanAccess(bool add, bool edit, CancellationToken ct);
    Task<List<RevenueTypeDto>> GetTypes(CancellationToken ct);
    Task<ApiResponseModel<List<RevenueDto>>> GetPage(RevenueFilter filter, CancellationToken ct);
    Task<ApiResponseModel<int>> Save(int? id, RevenueInput input, CancellationToken ct);
}
