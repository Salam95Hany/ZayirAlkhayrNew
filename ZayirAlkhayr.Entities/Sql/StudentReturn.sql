-- Run after StudentWithdrawal.sql, before deploying the return feature.
SET XACT_ABORT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET ARITHABORT ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET NUMERIC_ROUNDABORT OFF;
BEGIN TRANSACTION;
IF COL_LENGTH('school.StudentWithdrawals','ReturnedAt') IS NULL
    ALTER TABLE school.StudentWithdrawals ADD ReturnedAt datetime2 NULL, ReturnedBy nvarchar(450) NULL REFERENCES dbo.AspNetUsers(Id),
        ReturnReason nvarchar(500) NULL, ReturnEnrollmentId int NULL REFERENCES school.StudentEnrollments(Id);
IF COL_LENGTH('school.StudentFees','AbsenceDiscount') IS NULL
    ALTER TABLE school.StudentFees ADD AbsenceDiscount decimal(18,2) NOT NULL CONSTRAINT DF_StudentFees_AbsenceDiscount DEFAULT 0;

IF COL_LENGTH('school.StudentFees','SettlementAdjustment') IS NULL
    ALTER TABLE school.StudentFees ADD SettlementAdjustment decimal(18,2) NOT NULL CONSTRAINT DF_StudentFees_SettlementAdjustment DEFAULT 0;

DECLARE @table int = OBJECT_ID('school.StudentWithdrawals'), @sql nvarchar(max) = N'';
-- The original script used an unnamed, single-column UNIQUE constraint.
SELECT @sql += CASE WHEN i.is_unique_constraint = 1 THEN N'ALTER TABLE school.StudentWithdrawals DROP CONSTRAINT '
    + QUOTENAME(i.name) ELSE N'DROP INDEX ' + QUOTENAME(i.name) + N' ON school.StudentWithdrawals' END + N';'
FROM sys.indexes i
WHERE i.object_id = @table AND i.is_unique = 1 AND i.has_filter = 0
AND INDEX_COL('school.StudentWithdrawals',i.index_id,1) = 'StudentEnrollmentId'
AND INDEX_COL('school.StudentWithdrawals',i.index_id,2) IS NULL;
EXEC sys.sp_executesql @sql;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=@table AND name='UX_Withdrawal_Open')
    EXEC(N'CREATE UNIQUE INDEX UX_Withdrawal_Open ON school.StudentWithdrawals(StudentEnrollmentId) WHERE ReturnedAt IS NULL');
IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE parent_object_id=@table AND name='CK_Withdrawal_Months_65')
BEGIN
    SET @sql = N'';
    SELECT @sql += N'ALTER TABLE school.StudentWithdrawals DROP CONSTRAINT ' + QUOTENAME(name) + N';'
    FROM sys.check_constraints WHERE parent_object_id=@table AND definition LIKE '%Months%'
        AND LOWER(definition) LIKE '%floor%' AND definition NOT LIKE '%Balance%';
    EXEC sys.sp_executesql @sql;
    ALTER TABLE school.StudentWithdrawals WITH CHECK ADD CONSTRAINT CK_Withdrawal_Months_65
        CHECK (Months BETWEEN 1 AND 6.5 AND Months * 2 = FLOOR(Months * 2));
END;
COMMIT;
