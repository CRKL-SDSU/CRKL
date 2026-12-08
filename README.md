# CRKL
CS 514 Final Project

CRKL-Space is a searchable catalog of space missions, agencies, spacecraft,
and launches: a MySQL database, a FastAPI backend, and a Next.js frontend.
Project website: <https://crkl-sdsu.github.io/CRKL/>

**Graders:** see [GRADING.md](GRADING.md) for starting the app, loading the
real data, and what to try.

## Original work and AI usage

We used AI coding assistants during development, as allowed by the CS 514 AI
policy. This section summarizes the original work beyond AI assistance and
where AI was used.

### Original work by the team

| Member | Original work |
| --- | --- |
| Christopher | API research: evaluating space-data APIs such as Launch Library 2, the data they return, and their formats, for importing real data |
| Kazuhiro | Data model, API endpoints, and SQL: the mission-centric schema with junction tables, the search and related-record SQL (`EXISTS` subqueries over the junction tables), the **Include related records** option, and the attributes shown on search result cards. **Phase 2:** the design and implementation of user tags and the Gmail-style search syntax (AND, `OR`, `-`, phrases, `tag:`, parentheses) and its rules with AI support; the schema changes for Launch Library 2 data; shareable explore URLs that identify records by source ID; and refreshing table statistics (`ANALYZE TABLE`) after the ETL load, after finding that related search was slow without it |
| Lia | Project structure, the first frontend pages (`legacy/vite-frontend` in the `phase1` tag), and the project website (`docs/`: About, Team, styles). **Phase 2:** the website update (styles, home page image, and Team page) |
| Ryan | Backend server skeleton (`backend/code/main.py`, `db_management.py`), the first database schema, and the code comments in the backend. **Phase 2:** the Launch Library 2 ETL pipeline (`backend/code/ingestion/`: extract, transform, load, with incremental loading), the data snapshot in `backend/data/snapshot/`, and the schema migration `specs/db/migrations/001_update_existing_schema.sql` |

**Design decisions made by the team:** basing the data model on Launch
Library 2; reducing the original design to four core entities (agencies,
missions, launches, spacecraft) connected through junction tables; keeping the
backend and database private behind a Next.js proxy; and running search in
MySQL instead of in the browser.
In Phase 2: starting with an empty database and loading real or sample data on
request; loading relationships only as Launch Library 2 records them, without
inferring new ones; storing image URLs and their credits instead of copying
images; and labeling sample data as "Dummy" so it is never shown as real data.

### Where AI was used

| Tool | Used for |
| --- | --- |
| GitHub Copilot, Claude Code | Implementing the FastAPI endpoints and the Next.js proxy from our OpenAPI spec and DDL; backend and frontend tests; the GitHub Actions CI workflow; Docker Compose and the local development script; the user guide and overview pages; rendering the ER diagram from `specs/db/diagram.mmd` |
| Claude Code (Phase 2) | Support in implementing shareable URLs, record images, the AI prompt button, light/dark theming, the data-loading scripts, and tests |

**How we reviewed AI output:** code changes went through pull requests;
backend tests, frontend type checks and tests, and a production build run in
GitHub Actions on every push; and queries were checked against MySQL with
`EXPLAIN`.
In Phase 2, we also loaded the full Launch Library 2 snapshot and checked the
search results and query speed against the real data.

**About `Co-authored-by` trailers:** Git operations (commits, pushes, pull
requests) were run through AI tools as a matter of habit, including for changes
written by hand. A trailer shows that a commit was made through an AI tool, not
that the AI wrote its content.

## Data source and license

The real data comes from the [Launch Library 2 API](https://thespacedevs.com/llapi)
by [The Space Devs](https://thespacedevs.com/), a nonprofit that provides it
for free. Their
[terms of use](https://github.com/TheSpaceDevs/Tutorials/blob/main/faqs/faq_TSD.md)
allow the data to be used and shared in projects built with it, and they
encourage caching it instead of querying the API from every client.

- **Attribution:** not required, but encouraged, so we credit The Space Devs
  here.
- **Included data:** the API responses we include in this repository are a
  snapshot for loading the database without hitting the API's rate limit
  (15 requests per hour). They are used in CRKL-Space's normalized schema and
  search, not republished as a mirror of the API.
- **Accuracy:** The Space Devs do not guarantee that the data is 100% accurate.
  Historic records come partly from third-party sources such as GCAT, Gunter's
  Space Page, and spacefacts.de.
- **Images:** we store image URLs only; the images themselves are not copied
  into this repository. Images belong to their owners (agencies, news outlets,
  photographers), not to The Space Devs, and most have an "Unknown" license, so
  the detail panel shows each image's credit and license name when the API
  provides them. Result cards use the API's thumbnails, which are square crops
  of photos.
- **Relationships:** we load the relationships as Launch Library 2 records
  them and do not infer new ones. Launch Library 2 lists the agencies behind a
  mission for only some missions (about 1,000 of the 7,600 in our snapshot,
  involving about 100 of the 350 agencies), so most real agencies have no
  related missions. It records most agency involvement as a
  launch's launch service provider, which CRKL shows on each launch as
  **Launch provider** and does not copy into a mission's agencies. The launch
  list responses we import also do not say which spacecraft flew on a launch,
  so real spacecraft have no related missions yet. Launch Library 2 also does
  not say what role an agency played in a mission, so real related agencies
  show no role, while the sample data shows **Primary** or **Contributor**.
  The sample data has more relationships than the real data for this reason.
- **Mission target and orbit:** Launch Library 2 has no field for a mission's
  destination. CRKL shows the name of the mission's orbit as Launch Library 2
  records it (for example, **Orbit: Lunar Orbit** for Apollo 11), and leaves
  **Target** empty for real missions. We don't use the orbit's celestial body
  as the target, because Launch Library 2 records Earth there even for orbits
  such as Mars Orbit.
- **Sample data:** the records in `specs/db/dummy_data.sql` are fictional
  sample data in the Launch Library 2 format, kept for testing. They are not
  loaded by default (see [Load data](#load-data)). Their `source_provider` is
  `dummy`, so the site labels them "Source: Dummy" and never presents them as
  Launch Library 2 records.

## Search syntax and tags

The search box on `/explore` accepts Gmail-style queries:

| Query | Matches |
| --- | --- |
| `mars rover` | records matching both words (AND is the default) |
| `mars OR venus` | either word (`OR` must be uppercase) |
| `-radar` | records that do **not** match the word |
| `"south pole"` | the exact phrase |
| `tag:moon`, `tag:"ocean worlds"` | missions with that tag; agencies, spacecraft, and launches match through their missions |
| `(tag:moon OR tag:mars) radar` | parentheses group terms; `OR` binds tighter than the implicit AND |

Malformed queries, such as `(mars` without a closing parenthesis, return a 400
error with a message that the page shows.

**Shareable links:** the page keeps its search and open record in the URL, so
a link opens the same view:

| URL | Opens |
| --- | --- |
| `/explore?q=jaxa` | a mission search for `jaxa` |
| `/explore?in=launches&q=lunar&related=0` | a launch search without related records |
| `/explore?open=agencies/ll2/44` | NASA's detail panel |
| `/explore?in=launches&q="Apollo 11"&open=launches/ll2/aed29ce0-d4e3-4177-b286-d186c7b21354` | a search with Saturn V \| Apollo 11 open |

`in` is `missions` (the default), `agencies`, `spacecraft`, or `launches`;
`related=0` turns off **Include related records**; and `open` names a record
as `<type>/<source>/<source ID>`, so a link opens the same record on any
database that loaded the same data, even though the database's own IDs may
differ.

**Tags** are user-defined labels on missions. Anyone can add or remove them in
a mission's detail view; there is no login yet, so tags are recorded
anonymously (`mission_tags.created_by` is `NULL`). The `users` table is in
place so tags can record who added them once authentication is added. Tag
names are stored lowercase with single spaces, can use letters, digits,
spaces, and hyphens, and are at most 30 characters; a mission can have up to
10 tags. Clicking a tag on a result card or in a detail view searches for it.

After pulling this change, recreate the database so the new tables exist:
`docker compose down -v && docker compose up --build`, or rerun `DDL.sql` for
a local MySQL, then [load the data](#load-data) again.

## Start the servers

There are two ways to run CRKL-Space. Both serve the app at
<http://localhost:3000/explore>, so run one at a time.

| | [A. Docker](#a-docker) | [B. Local](#b-local-without-docker) |
| --- | --- | --- |
| Use it for | Trying the app, demos, grading | Day-to-day development |
| Start | `docker compose up --build` | `scripts/dev.sh` |
| Stop | `docker compose down` | Ctrl+C |
| You need | Docker Desktop only | Homebrew MySQL 8.0, Python 3.12, Node.js 20 |
| Database | `mysql-data` Docker volume, empty until you [load data](#load-data) | Your Homebrew MySQL `crkl_db` |
| Code changes | Rebuild: `docker compose up -d --build <service>` | Picked up on save (auto-reload) |

The two setups use separate databases: data changed in one does not appear in
the other.

### A. Docker

Docker Compose starts MySQL, the FastAPI backend, and the Next.js frontend. You only need
[Docker Desktop](https://www.docker.com/products/docker-desktop/).

To run the exact version submitted for Phase 2, use the `phase2` tag:
`git clone --branch phase2 https://github.com/CRKL-SDSU/CRKL.git`.
The Phase 1 submission is still available with the `phase1` tag.

```bash
cp .env.example .env      # then replace both placeholder passwords in .env with your own
docker compose up --build
```

Open <http://localhost:3000/explore>. Only port 3000 is published; the backend
and database are reachable only inside the Compose network.

On first start, MySQL runs `specs/db/DDL.sql` and
`docker/mysql/03-app-user.sh`, so the database starts with empty tables.
Then [load data](#load-data). The data is kept in the `mysql-data` volume
across restarts, and the passwords in `.env` are applied only on that first
start. To start over with an empty database:

```bash
docker compose down -v
docker compose up
```

#### Load data

While the services are running, load data from a second terminal:

| To… | Run |
| --- | --- |
| Add the real data from the Launch Library 2 snapshot | `docker compose run --rm load-real-data` |
| Replace all data with the real data | `docker compose run --rm load-real-data --replace` |
| Load the sample data into an empty database | `docker compose run --rm load-dummy-data` |
| Replace all data with the sample data | `docker compose run --rm load-dummy-data --replace` |

- `load-real-data` runs the ETL on the snapshot files in
  `backend/data/snapshot/` and does not call the API. Rerunning it updates the
  real records instead of adding duplicates, and keeps any sample data.
- The sample data uses fixed IDs, so without `--replace` it only loads into an
  empty database.
- `--replace` deletes every mission, agency, spacecraft, launch, and tag
  (including tags added on the site) before loading.

### B. Local (without Docker)

`scripts/dev.sh` starts Homebrew MySQL if it is not running, the backend with
auto-reload, and the Next.js dev server, checks that each one is ready, and
prefixes their logs with `[backend]` and `[frontend]`.

**One-time setup**

1. Install and start MySQL 8.0, then create the database and the `crkl`
   user, and load data, as described in
   [`specs/db/README.md`](specs/db/README.md):

   ```bash
   brew install mysql@8.0
   brew services start mysql@8.0
   ```

2. Install the backend dependencies and create the backend config:

   ```bash
   python3 -m pip install -r backend/requirements.txt
   cp backend/conf/local.example.yaml backend/conf/local.yaml
   ```

3. Provide the `crkl` user's password. It overrides the value in
   `local.yaml`:

   ```bash
   export CRKL_DB_USER_PASSWORD='your_mysql_password'
   ```

   With [direnv](https://direnv.net/), put that line in an `.envrc` and run
   `direnv allow`; the script loads it automatically.

The script runs `npm install` and creates `frontend/.env.local` (with the
same setting as `frontend/.env.example`) if they are missing.

**Run**

```bash
scripts/dev.sh
```

Open <http://localhost:3000/explore>. Press **Ctrl+C** to stop the backend and
frontend. MySQL keeps running as a Homebrew service; stop it with
`brew services stop mysql@8.0`.

If the Docker frontend is running, the script stops with a message; free
port 3000 first with `docker compose stop frontend`.

**Without the script**, start the two servers in separate terminals:

```bash
# Backend: http://127.0.0.1:8000 (API under /api/v1)
cd backend/code && python3 -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload

# Frontend: http://localhost:3000
cd frontend && npm install && npm run dev
```

Check the backend's database connection with
`curl http://127.0.0.1:8000/api/v1/health`.

## Frontend

The Next.js app in `frontend/` has two pages:

- `/explore`: the user-facing catalog. Search a resource collection, open a
  result's detail overlay, inspect related records, and move between them with
  the Back and Forward controls.
- `/`: an API console for list and detail requests against the REST API
  described in `specs/openapi/openapi.yaml`, showing the JSON responses.

The browser only calls same-origin `/api/v1` paths. The Next.js proxy in
`frontend/app/api/[...path]/route.ts` accepts the frontend's read-only
resource requests and forwards them server-side to `CRKL_BACKEND_URL`
(`http://127.0.0.1:8000` locally, `http://backend:8000` in Docker). The
backend URL is never exposed to client-side JavaScript, and the backend port
must not be published.

## Tests

The test suites do not require a running MySQL, backend, or frontend server.

Run the backend tests from the repository root:

```bash
python3 -m pip install -r backend/requirements-ci.txt
python3 -m pytest backend/tests
```

Run the frontend type check, tests, and production build:

```bash
cd frontend
npm install
npm run typecheck
npm test
npm run build
```

Run everything from the repository root:

```bash
python3 -m pytest backend/tests && \
  (cd frontend && npm run typecheck && npm test && npm run build)
```

GitHub Actions runs the same checks for pushes and pull requests.
