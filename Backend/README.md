# TeamLink Backend

## .NET SDK version

The author of this structure used .NET SDK 11.0.100.

## Build and run

The application requires a database. Please read the root root [README.md](../README.md) for instructions on how to manage the database.

You can build and run using the following command (in the **Backend** folder):

```bash
dotnet build
dotnet run --project src/TeamLink.Api/TeamLink.Api.csproj
```

or directly from the **TeamLink.Api** folder:

```bash
dotnet build
dotnet run
```

## Migrations and database

Set `ConnectionStrings__DefaultConnection` in the .env file or in the current PowerShell session before running the application.

On startup, the API applies all pending Entity Framework Core migrations automatically. If PostgreSQL is unavailable or migration fails, startup fails with the database error. You need to install `pg_trgm` extension in the database to use the message-search index (Docker Compose ensures this).

To migrate the database manually, run the following commands in the **Backend** folder.

Install (or update) the EF CLI to match the project's EF Core version (11):

```powershell
# Install
dotnet tool install --global dotnet-ef --version 11.0.0
# Update
dotnet tool update --global dotnet-ef --version 11.0.0
```

Create a migration after changing the models or entity configurations:

```powershell
dotnet ef migrations add DescribeChange --project src\TeamLink.Api\TeamLink.Api.csproj --startup-project src\TeamLink.Api\TeamLink.Api.csproj --output-dir Data\Migrations
```

Remove the latest migration (if not applied to the database):

```powershell
dotnet ef migrations remove --project src\TeamLink.Api\TeamLink.Api.csproj --startup-project src\TeamLink.Api\TeamLink.Api.csproj
```

Apply pending migrations manually:

```powershell
dotnet ef database update --project src\TeamLink.Api\TeamLink.Api.csproj --startup-project src\TeamLink.Api\TeamLink.Api.csproj
```

To roll back to a specific earlier migration, pass its migration name instead of leaving the target implicit:

```powershell
dotnet ef database update PreviousMigrationName --project src\TeamLink.Api\TeamLink.Api.csproj --startup-project src\TeamLink.Api\TeamLink.Api.csproj
```

## Documentation

Follow official Backend documentation in the [Software Design Document](https://github.com/PatricijaBt/TeamLink/blob/main/1_Laboratory_work.pdf).

## User endpoints

All endpoints require JWT authentication.

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/v1/users/me` | Get current user profile |
| PATCH | `/api/v1/users/me` | Update profile |
| PUT | `/api/v1/users/me/avatar` | Upload or replace avatar |
| GET | `/api/v1/users/{id}` | Get public user profile |
| GET | `/api/v1/users?q=...` | Search users by name |
| GET | `/api/v1/users/{id}/avatar/{fileName}` | Get user avatar |

### Avatar storage

Avatars are uploaded using `multipart/form-data` with the `file` field. Supported formats are PNG and JPEG, up to 5 MiB.

Files are stored locally in `uploads/avatars` by default. The storage path can be configured using `AvatarStorage__Path`. Docker Compose uses a persistent volume for avatar storage.