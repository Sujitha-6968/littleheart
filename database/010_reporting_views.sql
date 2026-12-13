-- Run AFTER the API has created the tables (start it once, or run `dotnet ef database update`).
-- Reporting views written in plain T-SQL: aggregation and window functions that complement the EF Core model.
USE LittleHeart;
GO

-- Pump sessions and volume per day, per user.
CREATE OR ALTER VIEW dbo.vw_DailyPumpTotals AS
SELECT
    f.UserId,
    CAST(f.At AS date)            AS [Day],
    COUNT(*)                      AS Sessions,
    SUM(f.AmountMl)               AS TotalMl,
    AVG(f.DurationMin * 1.0)      AS AvgMinutes
FROM dbo.FeedingEntries AS f
WHERE f.Kind = 'Pump'
GROUP BY f.UserId, CAST(f.At AS date);
GO

-- Weight with the change since the previous measurement and a 3-reading moving average.
CREATE OR ALTER VIEW dbo.vw_WeightTrend AS
SELECT
    v.UserId,
    v.At,
    v.WeightKg,
    v.WeightKg - LAG(v.WeightKg) OVER (PARTITION BY v.UserId ORDER BY v.At) AS GainSincePreviousKg,
    AVG(v.WeightKg) OVER (
        PARTITION BY v.UserId ORDER BY v.At
        ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)                           AS MovingAvg3Kg
FROM dbo.Vitals AS v
WHERE v.WeightKg IS NOT NULL;
GO

-- Medication adherence per day. DoseLogs.Slot is epoch milliseconds (UTC).
CREATE OR ALTER VIEW dbo.vw_MedicationAdherence AS
SELECT
    d.UserId,
    m.Name AS Medication,
    CAST(DATEADD(SECOND, CAST(d.Slot / 1000 AS int), '1970-01-01') AS date) AS [Day],
    SUM(CASE WHEN d.Status = 'Given'   THEN 1 ELSE 0 END) AS DosesGiven,
    SUM(CASE WHEN d.Status = 'Skipped' THEN 1 ELSE 0 END) AS DosesSkipped
FROM dbo.DoseLogs AS d
JOIN dbo.Medications AS m ON m.Id = d.MedicationId
GROUP BY d.UserId, m.Name, CAST(DATEADD(SECOND, CAST(d.Slot / 1000 AS int), '1970-01-01') AS date);
GO

-- Try them:
-- SELECT TOP 20 * FROM dbo.vw_DailyPumpTotals     ORDER BY [Day] DESC;
-- SELECT        * FROM dbo.vw_WeightTrend         ORDER BY At;
-- SELECT        * FROM dbo.vw_MedicationAdherence ORDER BY [Day] DESC;
