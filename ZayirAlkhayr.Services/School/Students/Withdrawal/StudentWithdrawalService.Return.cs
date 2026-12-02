using System.Data;
using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using ZayirAlkhayr.Entities.Common;
using ZayirAlkhayr.Entities.Contracts.DTOs.School;
using ZayirAlkhayr.Entities.Models.School;
using ZayirAlkhayr.Services.Common;

namespace ZayirAlkhayr.Services.School.Students.Withdrawal;

public partial class StudentWithdrawalService
{
    public async Task<ApiResponseModel<StudentReturnPreview>> PreviewReturn(int enrollmentId, int? stageId, CancellationToken ct)
    {
        static ApiResponseModel<StudentReturnPreview> Fail(string message) =>
            ApiResponseModel<StudentReturnPreview>.Failure(new Error(message));
        var authorized = await db.PagePermission.AnyAsync(p => p.UserId == user.UserId &&
            db.Roles.Any(r => r.Id == p.ApplicationId && (r.Name == "SupperAdmin" ||
                (r.Name == "School_ManageStudents_Withdrawals" && p.CanEdit))), ct);
        if (!authorized) return Fail("تحتاج إلى صلاحية تعديل الطلاب المنسحبين.");

        var withdrawal = await db.StudentWithdrawals.AsNoTracking().Include(w => w.Fees)
            .Include(w => w.StudentEnrollment).ThenInclude(e => e.AcademicYear)
            .Include(w => w.StudentEnrollment).ThenInclude(e => e.StudentFees)
            .SingleOrDefaultAsync(w => w.StudentEnrollmentId == enrollmentId && w.ReturnedAt == null, ct);
        if (withdrawal == null) return Fail("لا يوجد سجل انسحاب مفتوح لهذا القيد. راجع السجلات القديمة يدويًا.");
        var enrollment = withdrawal.StudentEnrollment;
        if (enrollment.StudentStatusId != StudentStatus.Withdrawn ||
            await db.StudentEnrollments.AnyAsync(e => e.StudentId == enrollment.StudentId &&
                e.Id != enrollmentId && (e.IsCurrent || e.EnrollmentDate > enrollment.EnrollmentDate), ct))
            return Fail("تغير قيد الطالب أو لديه قيد أحدث.");

        var today = DateTime.UtcNow.EgyptNow().Date;
        var years = await db.AcademicYears.AsNoTracking().Where(y => y.IsCurrent).Take(2).ToListAsync(ct);
        if (years.Count != 1 || today < years[0].StartDate.Date || today > years[0].EndDate.Date ||
            today < withdrawal.WithdrawalDate.Date)
            return Fail("تحقق من السنة الدراسية الحالية وتواريخ القيد والانسحاب.");
        var year = years[0];
        var newYear = year.Id != enrollment.AcademicYearId;
        var days = (today - withdrawal.WithdrawalDate.Date).Days;
        var stages = new List<ReturnStage>();
        var fees = new List<ReturnFee>();
        var stage = enrollment.AcademicStageId;
        if (newYear)
        {
            if (year.StartDate <= enrollment.AcademicYear.StartDate ||
                await db.StudentEnrollments.AnyAsync(e => e.StudentId == enrollment.StudentId && e.AcademicYearId == year.Id, ct))
                return Fail("يوجد قيد لهذه السنة أو أن السنة المحددة أقدم من سنة الانسحاب.");
            stages = await db.AcademicStages.Where(s => db.FeeTemplates.Any(t => t.AcademicYearId == year.Id && t.AcademicStageId == s.Id))
                .OrderBy(s => s.Id).Select(s => new ReturnStage(s.Id, s.Name)).ToListAsync(ct);
            if (stages.Count == 0) return Fail("لم تُضبط رسوم المراحل للسنة الجديدة.");
            stage = stageId ?? (stages.Any(s => s.Id == stage) ? stage : stages[0].Id);
            if (!stages.Any(s => s.Id == stage)) return Fail("لم تُضبط رسوم المرحلة لهذه السنة.");
            var templates = await db.FeeTemplates.Where(t => t.AcademicStageId == stage && t.AcademicYearId == year.Id)
                .OrderBy(t => t.Id).Select(t => new { t.FeeTypeId, t.FeeType!.Name, t.Amount }).ToListAsync(ct);
            if (templates.Any(t => t.Amount < 0) || templates.GroupBy(t => t.FeeTypeId).Any(g => g.Count() > 1))
                return Fail("راجع مبالغ قوالب الرسوم وتكرار أنواعها لهذه المرحلة.");
            fees.AddRange(templates.Select(t => new ReturnFee(t.FeeTypeId, t.Name, Money((decimal)t.Amount), 0, Money((decimal)t.Amount), 0)));
        }
        else
        {
            if (!enrollment.IsCurrent) return Fail("القيد ليس القيد الحالي للطالب.");
            var active = enrollment.StudentFees.Where(f => f.Status != StudentFeeStatus.Cancelled).ToDictionary(f => f.Id);
            if (active.Count != withdrawal.Fees.Count) return Fail("تغيرت رسوم القيد منذ الانسحاب.");
            foreach (var line in withdrawal.Fees.OrderBy(f => f.StudentFeeId))
            {
                if (!active.TryGetValue(line.StudentFeeId, out var fee) || Money((decimal)fee.NetAmount) != line.Net ||
                    Money((decimal)fee.PaidAmount) != line.Paid)
                    return Fail("تغيرت بيانات الرسوم أو السداد منذ الانسحاب.");
                var annualNet = line.Net + fee.AbsenceDiscount;
                var discount = line.IsTuition ? Math.Min(line.Net, Money(annualNet * days / 195m)) : 0;
                var paid = withdrawal.Status == SettlementStatus.Paid ? line.Due : line.Paid;
                fees.Add(new ReturnFee(fee.Id, line.FeeName, annualNet, discount, line.Net - discount, paid));
            }
        }
        var preview = new StudentReturnPreview(withdrawal.Id, enrollmentId, today, year.Name, year.Id, stage,
            newYear, days, withdrawal.Status, withdrawal.Balance, stages, fees, "");
        var token = Convert.ToHexString(SHA256.HashData(JsonSerializer.SerializeToUtf8Bytes(preview)));
        return ApiResponseModel<StudentReturnPreview>.Success(GenericErrors.GetSuccess, preview with { Token = token });
    }

    public async Task<ApiResponseModel<string>> ConfirmReturn(StudentReturnRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Reason) || request.Reason.Trim().Length > 500)
            return ApiResponseModel<string>.Failure(new Error("أدخل سبب الرجوع في 500 حرف على الأكثر."));
        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        try
        {
            var result = await PreviewReturn(request.EnrollmentId, request.StageId, ct);
            if (!result.IsSuccess) return ApiResponseModel<string>.Failure(new Error(result.Message!));
            var preview = result.Results!;
            if (request.Token != preview.Token) return ApiResponseModel<string>.Failure(RefreshPreview);
            var withdrawal = await db.StudentWithdrawals.Include(w => w.StudentEnrollment).ThenInclude(e => e.StudentFees)
                .SingleAsync(w => w.Id == preview.WithdrawalId, ct);
            var enrollment = withdrawal.StudentEnrollment;
            var target = enrollment;
            if (preview.NewYear)
            {
                enrollment.IsCurrent = false;
                target = new StudentEnrollment { StudentId = enrollment.StudentId, AcademicYearId = preview.YearId,
                    AcademicStageId = preview.StageId, StudyPeriodId = enrollment.StudyPeriodId, IsCurrent = true,
                    StudentStatusId = StudentStatus.Present, EnrollmentDate = preview.Date };
                foreach (var line in preview.Fees)
                    target.StudentFees.Add(new StudentFee { FeeTypeId = line.FeeId, TotalAmount = (double)line.Net,
                        NetAmount = (double)line.Net, RemainingAmount = (double)line.Net,
                        Status = line.Net == 0 ? StudentFeeStatus.Paid : StudentFeeStatus.Pending });
                db.StudentEnrollments.Add(target);
                await db.SaveChangesAsync(ct);
            }
            else
            {
                enrollment.StudentStatusId = StudentStatus.Present;
                enrollment.StudentStatusReason = null;
                var fees = enrollment.StudentFees.ToDictionary(f => f.Id);
                foreach (var line in preview.Fees)
                {
                    var fee = fees[line.FeeId];
                    fee.SettlementAdjustment += line.Paid - Money((decimal)fee.PaidAmount);
                    fee.AbsenceDiscount += line.Discount;
                    fee.DiscountAmount = (fee.DiscountAmount ?? 0) + (double)line.Discount;
                    fee.NetAmount = (double)line.Net;
                    fee.PaidAmount = (double)line.Paid;
                    fee.RemainingAmount = (double)(line.Net - line.Paid);
                    fee.Status = line.Paid >= line.Net ? StudentFeeStatus.Paid :
                        line.Paid == 0 ? StudentFeeStatus.Pending : StudentFeeStatus.PartiallyPaid;
                }
            }
            withdrawal.ReturnedAt = DateTime.UtcNow.EgyptNow();
            withdrawal.ReturnedBy = user.UserId;
            withdrawal.ReturnReason = request.Reason.Trim();
            withdrawal.ReturnEnrollmentId = target.Id;
            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
            return ApiResponseModel<string>.Success(GenericErrors.UpdateSuccess);
        }
        catch (DbUpdateException) { return ApiResponseModel<string>.Failure(RefreshPreview); }
        catch (Microsoft.Data.SqlClient.SqlException ex) when (ex.Number == 1205)
        { return ApiResponseModel<string>.Failure(RefreshPreview); }
    }
}
