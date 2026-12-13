-- A small query-tuning exercise: read an execution plan and see an index do its job.
-- In SSMS / Azure Data Studio: Query > Include Actual Execution Plan, then run each block.
USE LittleHeart;
GO
SET STATISTICS IO ON;
SET STATISTICS TIME ON;
GO

-- 1) The query the app runs for a vitals chart: one user's readings in a date range.
DECLARE @user uniqueidentifier = (SELECT TOP 1 UserId FROM dbo.Vitals);
SELECT At, WeightKg, Spo2
FROM dbo.Vitals
WHERE UserId = @user AND At >= DATEADD(DAY, -30, SYSDATETIME())
ORDER BY At;
-- EF Core created IX_Vitals_UserId_At on (UserId, At). The plan should show an Index Seek, no Sort,
-- because the index already stores rows in the order the query wants.
GO

-- 2) Compare: force a scan by ignoring the index and look at the logical reads in the Messages tab.
DECLARE @user2 uniqueidentifier = (SELECT TOP 1 UserId FROM dbo.Vitals);
SELECT At, WeightKg, Spo2
FROM dbo.Vitals WITH (INDEX(0))   -- 0 = clustered index / table scan
WHERE UserId = @user2 AND At >= DATEADD(DAY, -30, SYSDATETIME())
ORDER BY At;
-- Expect: Clustered Index Scan + Sort. Talking point: the (UserId, At) index matches the filter
-- AND the ORDER BY, which is why composite index column order matters.
GO

-- 3) Parameterisation: EF Core sends @p0, @p1 ... parameters (bind variables), so the plan is cached
--    and reused, and SQL injection is not possible through these queries.
GO
