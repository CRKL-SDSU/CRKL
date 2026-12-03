# CRKL Backend

The backend is a FastAPI service that provides the CRKL REST API. It runs on
`http://127.0.0.1:8000` by default, with API routes under `/api/v1`.

## Setup

From the repository root, install the backend dependencies:

```bash
python3 -m pip install -r backend/requirements.txt
```

Create the local database configuration:

```bash
cp backend/conf/local.example.yaml backend/conf/local.yaml
```

Set the MySQL password through the environment. The environment variable takes
precedence over the password in `local.yaml`:

```bash
export CRKL_DB_USER_PASSWORD='your_mysql_password'
```

If using `direnv`, put that export in a repository `.envrc` file and run
`direnv allow`.

## Run the API

Start MySQL, then run the API from the repository root:

```bash
cd backend/code
python3 main.py
```

When using the repository `.envrc`, start the backend through direnv so
`CRKL_DB_USER_PASSWORD` is available:

```bash
cd backend/code
direnv exec ../.. python3 main.py
```

The frontend's Next.js BFF connects to this private API server. Do not expose
port `8000` publicly when the frontend is deployed as the public entrypoint.

The default configuration file is `backend/conf/local.yaml`. To use another
configuration such as `backend/conf/foobar.yaml`, set `CRKL_CONFIG_PATH`
before starting the API:

```bash
export CRKL_CONFIG_PATH="$PWD/backend/conf/foobar.yaml"
cd backend/code
python3 main.py
```

Check that the service is running:

```bash
curl http://127.0.0.1:8000/
curl http://127.0.0.1:8000/api/v1/health
```

The health endpoint reports whether the API can connect to the configured
`crkl_db` MySQL database.

## Load data (ETL)

`code/ingestion/` is the ETL pipeline that loads real data from the
[Launch Library 2 API](https://thespacedevs.com/llapi) into MySQL:

| File | Step |
| --- | --- |
| `extractor.py` | Fetches agencies, spacecraft, and launches page by page, with checkpoints and a cache in `backend/data/cache/` to stay within the API's limit of 15 requests per hour |
| `transformer.py` | Fits each record to our columns, and collects the missions nested inside launches |
| `loader.py` | Upserts on `(source_provider, source_id)`, so a rerun updates records instead of duplicating them, then fills the junction tables |
| `manager.py` | Runs the steps in order, then refreshes MySQL's table statistics with `ANALYZE TABLE` |

The extractor reads finished fetches from `backend/data/cache/` and only calls
the API for what is missing. To load the snapshot in the repository without
calling the API, copy it into the cache first, then run the manager from
`backend/code`:

```bash
mkdir -p backend/data/cache
cp backend/data/snapshot/*.json backend/data/cache/
cd backend/code
python3 -m ingestion.manager
```

With Docker, `docker compose run --rm load-real-data` does the same; see
[Load data](../README.md#load-data) in the main README.

Relationships are loaded as Launch Library 2 records them: launches link to
their missions and their launch provider, only some missions list their
agencies (with no role), and each mission keeps its orbit's name in
`missions.orbit` while `target_body` stays empty.

## Tests

Backend tests use mocked database calls, so they do not require MySQL or a
running API server.

Install the CI test dependencies and run the suite from the repository root:

```bash
python3 -m pip install -r backend/requirements-ci.txt
python3 -m pytest backend/tests
```

GitHub Actions runs this suite automatically for pushes and pull requests.
