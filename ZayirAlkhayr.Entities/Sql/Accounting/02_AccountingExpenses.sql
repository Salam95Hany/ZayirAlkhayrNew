SET XACT_ABORT ON;
BEGIN TRANSACTION;

DECLARE @root nvarchar(128), @page nvarchar(128);
SELECT @root = r.Id FROM dbo.AspNetRoles r
JOIN config.Applications a ON a.ApplicationId = r.Id
WHERE r.NormalizedName = 'ACCOUNTING';
IF @root IS NULL OR OBJECT_ID(N'accounting.Transactions', N'U') IS NULL
    THROW 50001, N'نفذ سكربت تهيئة إدارة الحسابات أولا.', 1;

SELECT @page = Id FROM dbo.AspNetRoles WITH (UPDLOCK,HOLDLOCK) WHERE NormalizedName = 'ACCOUNTING_EXPENSES';
IF @page IS NULL
BEGIN
    SET @page = CONVERT(nvarchar(36),NEWID());
    INSERT dbo.AspNetRoles(Id,Name,NormalizedName,ConcurrencyStamp) VALUES (@page,'Accounting_Expenses','ACCOUNTING_EXPENSES',NEWID());
END;
IF NOT EXISTS (SELECT 1 FROM config.Applications WHERE ApplicationId = @page)
    INSERT config.Applications(ApplicationId,ApplicationName,ParentId,IsActive,DisplayOrder)
    VALUES (@page,N'المصروفات',@root,1,2);
COMMIT;
