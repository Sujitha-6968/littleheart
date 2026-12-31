# Deploying to Azure (planned)

Not deployed yet. This is the setup I would use, with GitHub Actions or Azure DevOps.

| Part | Azure service |
|---|---|
| Angular build output | Azure Static Web Apps (or Blob Storage + Azure CDN) |
| ASP.NET Core API | Azure App Service (Linux) |
| Database | Azure SQL Database (the free offer or the smallest tier) |
| Secrets | App Service configuration, or Key Vault references |
| Logs | Application Insights |

## Steps

1. Create a resource group, an Azure SQL server and database, and an App Service plan.
2. Set the API configuration (App Service > Environment variables):
   - `ConnectionStrings__Default` = the Azure SQL connection string
   - `Jwt__Key` = a long random string (32+ characters)
   - `Cors__Origins__0` = the URL of the frontend
   - `ASPNETCORE_ENVIRONMENT` = `Production` (schema is applied by migrations, not `EnsureCreated`)
3. Create and commit EF migrations: `dotnet ef migrations add InitialCreate -p src/LittleHeart.Infrastructure -s src/LittleHeart.Api`. Apply them in the pipeline with a migration bundle (`dotnet ef migrations bundle`).
4. Point `frontend/src/environments/environment.production.ts` at the deployed API URL (`https://<api>.azurewebsites.net/api`).
5. Deploy from CI.

## GitHub Actions (backend deploy job, add after the test job)

```yaml
deploy-api:
  needs: backend
  if: github.ref == 'refs/heads/main'
  runs-on: ubuntu-latest
  steps:
    - uses: actions/checkout@v4
    - uses: actions/setup-dotnet@v4
      with: { dotnet-version: 10.0.x }
    - run: dotnet publish backend/src/LittleHeart.Api -c Release -o publish
    - uses: azure/webapps-deploy@v3
      with:
        app-name: <your-app-service-name>
        publish-profile: ${{ secrets.AZURE_WEBAPP_PUBLISH_PROFILE }}
        package: publish
```

## Azure DevOps equivalent

```yaml
trigger: [main]
pool: { vmImage: ubuntu-latest }
steps:
  - task: UseDotNet@2
    inputs: { packageType: sdk, version: 10.0.x }
  - script: dotnet test backend/LittleHeart.slnx -c Release
  - script: dotnet publish backend/src/LittleHeart.Api -c Release -o $(Build.ArtifactStagingDirectory)
  - task: AzureWebApp@1
    inputs:
      azureSubscription: <service connection>
      appName: <your-app-service-name>
      package: $(Build.ArtifactStagingDirectory)
```

Check the task versions in your Azure DevOps organisation before using this.

## Security checklist before real data goes in

- Move the JWT key to Key Vault; rotate it.
- Restrict CORS to the exact frontend origin.
- Turn on Azure SQL auditing and encryption; choose an EU region.
- Add a privacy policy and a data-processing statement (GDPR).
- Consider HttpOnly cookies instead of `localStorage` for the token.

## Stretch: event-driven extension

Write domain events (for example "dose missed") to an `Outbox` table in the same transaction as the change, and have a background service publish them to Azure Service Bus. This avoids losing events when the broker is unavailable.
