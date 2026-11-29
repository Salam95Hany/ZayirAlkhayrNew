using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ZayirAlkhayr.Entities.Contracts.DTOs.Accounting;
using ZayirAlkhayr.Interfaces.Accounting;

namespace ZayirAlkhayr.Controllers.Accounting;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class AccountingRevenuesController(IAccountingRevenueService service) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetPage([FromQuery] RevenueFilter filter, CancellationToken ct)
        => await service.CanAccess(false, false, ct) ? Ok(await service.GetPage(filter, ct)) : Forbid();

    [HttpGet("types")]
    public async Task<IActionResult> GetTypes(CancellationToken ct)
        => await service.CanAccess(false, false, ct) ? Ok(await service.GetTypes(ct)) : Forbid();

    [HttpPost]
    public async Task<IActionResult> Add(RevenueInput input, CancellationToken ct)
        => await service.CanAccess(true, false, ct) ? Ok(await service.Save(null, input, ct)) : Forbid();

    [HttpPut("{id:int:min(1)}")]
    public async Task<IActionResult> Edit(int id, RevenueInput input, CancellationToken ct)
        => await service.CanAccess(false, true, ct) ? Ok(await service.Save(id, input, ct)) : Forbid();
}
