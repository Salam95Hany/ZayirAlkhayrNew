using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ZayirAlkhayr.Entities.Contracts.DTOs.Accounting;
using ZayirAlkhayr.Interfaces.Accounting;

namespace ZayirAlkhayr.Controllers.Accounting;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class InstitutionAccountsController(IInstitutionAccountsService service) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetPage([FromQuery] InstitutionAccountsFilter filter, CancellationToken ct)
        => await service.CanView(ct) ? Ok(await service.GetPage(filter, ct)) : Forbid();
}
