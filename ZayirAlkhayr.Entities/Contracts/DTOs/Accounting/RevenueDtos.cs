using System.ComponentModel.DataAnnotations;

namespace ZayirAlkhayr.Entities.Contracts.DTOs.Accounting;

public class RevenueFilter
{
    public DateTime? From { get; set; }
    public DateTime? To { get; set; }
    [Range(1, int.MaxValue)] public int? TypeId { get; set; }
    [Range(1, 3)] public int? PaymentMethodId { get; set; }
    [Range(1, 100000000)] public int Page { get; set; } = 1;
}

public class RevenueInput
{
    [Range(typeof(decimal), "0.01", "9999999999999999.99")] public decimal TotalValue { get; set; }
    [Required] public DateTime? TransactionDate { get; set; }
    [Range(1, int.MaxValue)] public int ExpensesTypeId { get; set; }
    [Range(1, 3)] public int DonationMethodId { get; set; }
    [MaxLength(2000)] public string? Details { get; set; }
    public byte[]? Version { get; set; }
}

public record RevenueTypeDto(int Id, string Name);
public record RevenueDto(int Id, decimal TotalValue, DateTime TransactionDate, int ExpensesTypeId,
    string TypeName, int DonationMethodId, string? Details, byte[] Version);
