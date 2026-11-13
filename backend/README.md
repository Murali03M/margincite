# Margincite backend

A workspace adds a website. The service crawls it in the background and stores every page it found. Later plans add the checks, the suggestions, sign-in, and the Claude connector.

The crawler calls itself `MarginciteBot`. It obeys `robots.txt`, skips private and internal addresses, and keeps each workspace's sites separate.

## Requirements

Every command starts with this, because `cargo` and `psql` are not on the default `PATH`:

```bash
export PATH="$HOME/.cargo/bin:/opt/homebrew/bin:$PATH"
```

Rust is pinned to 1.100.0 for this crate only. Postgres 14 is already running locally. Use the database `margincite_dev` and nothing else.

## Settings

Copy the example and edit it:

```bash
cp .env.example .env
```

| Setting | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | Postgres URL for `margincite_dev` |
| `CRAWLER_CONTACT` | yes | Email or page URL sent with every crawl request. Replace the placeholder before crawling a real site. |
| `BIND_ADDR` | no | Defaults to `127.0.0.1:8787` |
| `DEV_API_TOKENS` | no | Comma-separated `token=email` pairs for local sign-in |
| `CHROME_PATH` | no | Chrome binary used to render pages that need JavaScript. Does nothing unless `RENDER_SITES_I_TRUST=yes` is also set. |
| `RENDER_SITES_I_TRUST` | no | Set to `yes` to allow rendering. Without it, `CHROME_PATH` is ignored and a warning is logged. |

**Warning:** rendering lets the pages being crawled make your machine fetch internal addresses (for example `127.0.0.1` or a cloud metadata address). Turn it on only on your own machine, for sites you own.

Example `.env`:

```bash
DATABASE_URL=postgres://murali@127.0.0.1:5432/margincite_dev
BIND_ADDR=127.0.0.1:8787
DEV_API_TOKENS=dev-token=you@example.com
CRAWLER_CONTACT=https://example.com/margincite-bot
```

## Database

```bash
createdb margincite_dev
set -a && . ./.env && set +a   # the service reads its settings from the environment
cargo run
```

`cargo run` does not read `.env` by itself. `scripts/dev.sh` in the repository root loads it for you and starts the web app too.

Starting the service applies the migrations. It listens on `BIND_ADDR` and runs the background worker in the same process. Ctrl-C stops both.

## Crawl a site

```bash
curl -s -X POST http://127.0.0.1:8787/api/v1/sites \
  -H "authorization: Bearer dev-token" \
  -H "content-type: application/json" \
  -d '{"url":"https://example.com"}'
```

The response includes `first_crawl_id`. Read it back:

```bash
curl -s http://127.0.0.1:8787/api/v1/crawls/CRAWL_ID \
  -H "authorization: Bearer dev-token"
```

`CRAWLER_CONTACT` is sent on every request the crawler makes. Set it to an address a site owner can use before you point this at a real site.

## Tests

Tests never contact a real website. Crawls in tests target a local fake site.

```bash
export DATABASE_URL=postgres://murali@127.0.0.1:5432/margincite_dev
CARGO_BUILD_JOBS=4 cargo test -- --test-threads=4
```

Coverage:

```bash
CARGO_BUILD_JOBS=4 cargo llvm-cov --fail-under-lines 80 -- --test-threads=4
```

The Chrome tests need `CHROME_PATH` (they do not need `RENDER_SITES_I_TRUST`). Without it they print a skip reason and pass.
