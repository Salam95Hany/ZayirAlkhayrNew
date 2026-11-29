SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF SCHEMA_ID(N'accounting') IS NULL EXEC(N'CREATE SCHEMA accounting AUTHORIZATION dbo');
IF OBJECT_ID(N'accounting.Transactions', N'U') IS NULL
BEGIN
    CREATE TABLE accounting.Transactions (
        Id int IDENTITY PRIMARY KEY,
        TransactionType nvarchar(16) NOT NULL CHECK (TransactionType IN ('Income','Expenses')),
        TotalValue decimal(18,2) NOT NULL CHECK (TotalValue > 0),
        TransactionDate date NOT NULL,
        ExpensesTypeId int NOT NULL REFERENCES school.ExpensesTypes(Id),
        DonationMethodId int NOT NULL CHECK (DonationMethodId BETWEEN 1 AND 3),
        Details nvarchar(2000) NULL,
        InsertUser nvarchar(450) NOT NULL REFERENCES dbo.AspNetUsers(Id),
        InsertDate datetime2 NOT NULL,
        UpdateUser nvarchar(450) NULL REFERENCES dbo.AspNetUsers(Id),
        UpdateDate datetime2 NULL,
        Version rowversion NOT NULL
    );
    CREATE INDEX IX_Transactions_Type_Date ON accounting.Transactions(TransactionType, TransactionDate DESC, Id DESC);
    CREATE INDEX IX_Transactions_Category_Date ON accounting.Transactions(ExpensesTypeId, TransactionType, TransactionDate DESC, Id DESC);
END;

DECLARE @root nvarchar(128), @page nvarchar(128);
SELECT @root = Id FROM dbo.AspNetRoles WITH (UPDLOCK,HOLDLOCK) WHERE NormalizedName = 'ACCOUNTING';
IF @root IS NULL
BEGIN
    SET @root = CONVERT(nvarchar(36),NEWID());
    INSERT dbo.AspNetRoles(Id,Name,NormalizedName,ConcurrencyStamp) VALUES (@root,'Accounting','ACCOUNTING',NEWID());
END;
IF NOT EXISTS (SELECT 1 FROM config.Applications WHERE ApplicationId = @root)
    INSERT config.Applications(ApplicationId,ApplicationName,ParentId,IsActive,DisplayOrder)
    SELECT @root,N'إدارة الحسابات',NULL,1,COALESCE(MAX(DisplayOrder),0)+1 FROM config.Applications WHERE ParentId IS NULL;

SELECT @page = Id FROM dbo.AspNetRoles WITH (UPDLOCK,HOLDLOCK) WHERE NormalizedName = 'ACCOUNTING_REVENUES';
IF @page IS NULL
BEGIN
    SET @page = CONVERT(nvarchar(36),NEWID());
    INSERT dbo.AspNetRoles(Id,Name,NormalizedName,ConcurrencyStamp) VALUES (@page,'Accounting_Revenues','ACCOUNTING_REVENUES',NEWID());
END;
IF NOT EXISTS (SELECT 1 FROM config.Applications WHERE ApplicationId = @page)
    INSERT config.Applications(ApplicationId,ApplicationName,ParentId,IsActive,DisplayOrder)
    VALUES (@page,N'الإيرادات',@root,1,1);
COMMIT;
