using System.ComponentModel.DataAnnotations;

namespace ZayirAlkhayr.Entities.Contracts.DTOs.Accounting;

public class InstitutionAccountsFilter : IValidatableObject
{
    public DateTime? From { get; set; }
    public DateTime? To { get; set; }
    [MaxLength(150)] public string? Search { get; set; }
    [Range(1, 3)] public int? Method { get; set; }
    [RegularExpression("^(Income|Expenses)$")] public string? Kind { get; set; }
    [Range(1, 100000000)] public int Page { get; set; } = 1;

    public IEnumerable<ValidationResult> Validate(ValidationContext context)
    {
        if (From?.Date > To?.Date)
            yield return new ValidationResult("تاريخ البداية بعد تاريخ النهاية.", new[] { nameof(To) });
    }
}

public record InstitutionMovementDto(int Id, string Kind, DateTime? Date, string? Party,
    string? Category, int? Method, double Amount, string? Details);
public record InstitutionAccountsDto(double Income, double Expenses, int TotalCount, List<InstitutionMovementDto> Rows)
{
    public double Net => Income - Expenses;
}
