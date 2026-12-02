using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ZayirAlkhayr.Entities.Contracts.DTOs.Accounting;
using ZayirAlkhayr.Interfaces.Accounting;

namespace ZayirAlkhayr.Controllers.Accounting;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class AccountingLedgerController(IAccountingLedgerService service) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetPage([FromQuery] LedgerFilter filter, CancellationToken ct)
        => await service.CanView(ct) ? Ok(await service.GetPage(filter, ct)) : Forbid();

    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary([FromQuery] LedgerFilter filter, CancellationToken ct)
        => await service.CanView(ct) ? Ok(await service.GetSummary(filter, ct)) : Forbid();

    [HttpGet("{origin}/{id:int:min(1)}")]
    public async Task<IActionResult> GetEntry(string origin, int id, CancellationToken ct)
    {
        if (!await service.CanView(ct)) return Forbid();
        var entry = await service.GetEntry(origin, id, ct);
        return entry == null ? NotFound() : Ok(entry);
    }
}
