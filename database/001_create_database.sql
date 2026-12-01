-- Creates the empty database. The tables are created by Entity Framework Core
-- (EnsureCreated on first start, or `dotnet ef database update` once you add migrations).
IF DB_ID(N'LittleHeart') IS NULL
BEGIN
    CREATE DATABASE LittleHeart;
END
GO
