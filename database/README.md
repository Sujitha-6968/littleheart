# Database scripts

The schema itself is owned by **EF Core** (code first). These scripts are the T-SQL side of the project.

| Script | When to run | What it is |
|---|---|---|
| `001_create_database.sql` | Optional, before the first API start | Creates the empty `LittleHeart` database |
| `010_reporting_views.sql` | After the tables exist | Three reporting views (aggregation, `LAG`, moving average) |
| `020_query_tuning_demo.sql` | After you have a few vitals rows | Execution-plan / index exercise |

Run them in SQL Server Management Studio, Azure Data Studio, or with `sqlcmd`:

```bash
sqlcmd -S localhost,1433 -U sa -P "LittleHeart_Dev#2026" -C -i database/010_reporting_views.sql
```

Table names and column names come from `AppDbContext`. If you rename a property there, update the views.
