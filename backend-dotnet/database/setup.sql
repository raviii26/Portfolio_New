IF DB_ID(N'PortfolioContactDB') IS NULL
BEGIN
    CREATE DATABASE PortfolioContactDB;
END
GO

USE PortfolioContactDB;
GO

IF OBJECT_ID(N'dbo.Contacts', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Contacts (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        Name NVARCHAR(120) NOT NULL,
        Email NVARCHAR(160) NOT NULL,
        Subject NVARCHAR(200) NOT NULL,
        Message NVARCHAR(4000) NOT NULL,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END
GO
