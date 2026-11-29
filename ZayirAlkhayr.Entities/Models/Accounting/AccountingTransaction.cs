using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;
using ZayirAlkhayr.Entities.Common;
using ZayirAlkhayr.Entities.Models.School;

namespace ZayirAlkhayr.Entities.Models.Accounting;

[Table("Transactions", Schema = "accounting")]
public class AccountingTransaction : AuditableEntity
{
    public int Id { get; set; }
    [MaxLength(16)] public string TransactionType { get; set; } = "";
    [Precision(18, 2)] public decimal TotalValue { get; set; }
    [Column(TypeName = "date")] public DateTime TransactionDate { get; set; }
    public int DonationMethodId { get; set; }
    public int ExpensesTypeId { get; set; }
    [DeleteBehavior(DeleteBehavior.NoAction)] public ExpensesType ExpensesType { get; set; } = null!;
    [MaxLength(2000)] public string? Details { get; set; }
    [Timestamp] public byte[] Version { get; set; } = null!;
}
