using System.ComponentModel.DataAnnotations;

namespace ZayirAlkhayr.Entities.Contracts.DTOs.Accounting;

public class LedgerFilter : InstitutionAccountsFilter
{
    [RegularExpression("^(institution|school|other)$")]
    public string? Source { get; set; }
}

public class LedgerEntry
{
    public string Source { get; set; } = "";
    public string Origin { get; set; } = "";
    public int Id { get; set; }
    public DateTime? Date { get; set; }
    public string? Party { get; set; }
    public string? Category { get; set; }
    public string? Reference { get; set; }
    public string? Details { get; set; }
    public int? Method { get; set; }
    public bool Incoming { get; set; }
    public decimal Amount { get; set; }
}

public record LedgerPage(int TotalCount, decimal Income, decimal Expenses, List<LedgerEntry> Rows)
{
    public decimal Net => Income - Expenses;
}

public record SourceBalance(string Source, decimal Income, decimal Expenses)
{
    public decimal Net => Income - Expenses;
}

public record LedgerSummary(List<SourceBalance> Sources)
{
    public decimal Income => Sources.Sum(s => s.Income);
    public decimal Expenses => Sources.Sum(s => s.Expenses);
    public decimal Net => Income - Expenses;
}
