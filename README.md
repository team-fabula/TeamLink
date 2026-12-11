# TeamLink monorepo

## Backend

Follow the [Backend README](Backend/README.md) for instructions.

## Frontend

Follow the [Frontend README](Frontend/README.md) for instructions.

## Containers

Backend and Frontend are treated as separate services and should be prepared to run in (separate) Docker containers. The Compose file is at the repository root. Separate Dockerfiles are placed in the respective directories.

## Run Applications

### Manually

Please refer to the README.md files in the respective directories for instructions on how to run the applications manually.

### Using Docker Compose

You can run or deploy the applications using Docker Compose from the repository root. It is configured to run all required services (including a PostgreSQL database).

Components are named as follows:
- `db` - PostgreSQL database
- `api` - Backend API
- `frontend` - frontend application (compiled static assets and exposed by the nginx proxy)
- `proxy` - nginx reverse proxy for the frontend and API

Docker Compose has a production base configuration and a development override. Both configurations read settings from `.env`. Running `docker compose` from the repository root automatically includes `docker-compose.override.yml`, which uses `ASPNETCORE_ENVIRONMENT` from `.env` and defaults to Development when it is unset. The override also publishes the API and database ports for local development.

So, overall, override is for local development, and the base configuration is for production. You can run the backend API in production mode while keeping the development override for local development by setting variable in `.env`.

Copy `.env.example` to `.env` and edit it to configure the applications/components. Shell environment variables override values in `.env`. Keep in mind that not all variables are overridable by shell environment variables.

Start everything (including overrides - Development mode):
```powershell
docker compose up -d --build
```

For production, specify only the base file so the development override is not loaded. This publishes only the proxy (PostgreSQL and the API remain on the internal network):
```powershell
docker compose -f docker-compose.yml up -d --build
```

#### Advanced usage

Build or start only specific services (without touching the others):
```powershell
docker compose up -d --build --no-deps COMPONENT_NAME [ANOTHER_COMPONENT_NAME ...]
```

`--no-deps` prevents starting the dependencies of the specified service. If you want to start a service and its dependencies (e.g., `api` will start `db`), omit `--no-deps`.

Only if needed, add `-f docker-compose.yml` to the command to run in production mode (without development override). Running production mode containers individually could not work as expected.

View logs or stop just one service:
```powershell
docker compose logs -f COMPONENT_NAME
docker compose stop COMPONENT_NAME
```

The backend readiness endpoint is available at `/health` on the API. It verifies database connectivity and returns only a status. Nginx intentionally does not forward `/health` through the public proxy.