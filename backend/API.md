# Margincite API

Base path `/api/v1`. Every request needs `Authorization: Bearer <token>`, except `GET /healthz`.

Every response is one envelope:

```json
{ "success": true, "data": {}, "error": null, "meta": null }
```

- `meta` is `{ "total", "page", "limit" }` on paged lists and `null` otherwise.
- Errors are `{ "success": false, "data": null, "error": "plain message", "meta": null }` with status 401, 404, 409, 422 or 429.
- Times are RFC 3339 strings.
- Paging: `page` starts at 1, `limit` defaults to 20 and is capped at 100.
- A resource in another workspace is 404.

## Me

- `GET /me` → `{ user_id, workspace_id, email }`

## Sites

`Site = { id, root_url, host, path_prefix, display_name, page_cap }`

- `GET /sites` → `Site[]`, no meta
- `GET /sites/{id}` → `Site`
- `POST /sites` with `{ "url": string, "name"?: string }` → 201 `Site & { first_crawl_id }`. 422 for an address that is not a public website, 409 if already added or when the workspace already has 25 sites ("You have reached the limit of 25 sites. Delete one to add another."), 429 once the 10 crawls of the day are used.
- `DELETE /sites/{id}` → `{ deleted: true }`

## Crawls

`Crawl = { id, site_id, status, trigger, stop_reason, robots_txt_found, sitemap_found, llms_txt_found, pages_crawled, pages_failed, error, score, html_pages }`

- `status`: `"queued" | "running" | "completed" | "failed"`
- `trigger`: `"manual" | "scheduled" | "first"`
- `stop_reason`: `"finished" | "page_cap" | "robots_blocked" | "site_unreachable" | "time_limit" | null`
- `score`: integer 0 to 100, or `null`
- `time_limit`: the crawl ran for 30 minutes and stopped. It ends as `completed` and keeps the pages it read.
- `robots_txt_found`: boolean, whether the site has a robots.txt. The file's text is never sent.
- `error`: string or `null`

Endpoints:

- `GET /sites/{id}/crawls` → paged `Crawl[]`, newest first
- `POST /sites/{id}/crawls` → 202 `Crawl`. 409 while a crawl is queued or running, 429 after 10 crawls in a day, a site's first crawl included.
- `GET /crawls/{id}` → `Crawl`

## Pages

`PageSummary = { id, crawl_id, url, depth, in_sitemap, status_code, content_type, fetch_error, needed_javascript }`

- `GET /crawls/{id}/pages` → paged `PageSummary[]`
- `GET /pages/{id}` → `PageSummary & { response_ms, bytes, is_https, x_robots_tag, text, facts }`
- `GET /pages/{id}/findings` → `[{ check_id, category, severity, title, evidence }]`, most severe first, no meta

`facts` is `null` or:

```
{ title, meta_description, h1s: string[], headings: [{ level, text }], canonical, robots_meta,
  has_viewport, word_count, structured_data: any[], structured_data_errors,
  links: [{ url, text, nofollow }], images: [{ src, alt | null }], has_scripts,
  published, modified, author }
```

`text` is the page's extracted text, or `null` for older crawls.

## Suggestions

`SuggestionOut = { id, check_id, category, severity, effort, title, open, done, dismissed, priority }`

- `category`: `"technical" | "ai_readiness" | "content"`
- `severity`, `effort`: 1 to 3
- `open`, `done`, `dismissed`: counts of items in each status
- `priority`: number, higher first

Endpoints:

- `GET /sites/{id}/summary` →

  ```
  { site: Site, latest_crawl: Crawl | null, score: int | null,
    counts: { open, done, dismissed },
    by_category: [{ category, open }],          // always three entries
    top: SuggestionOut[],                        // up to 5, only those with open > 0
    info: { pages_crawled, html_pages, sitemap_found, llms_txt_found, reach_basis: "pages" } }
  ```

  `score` and `info` come from the latest completed crawl. `latest_crawl` is the newest crawl of any status, so it can be running while a score from the previous crawl is shown.

- `GET /sites/{id}/suggestions?status=&category=&page=&limit=` → paged `SuggestionOut[]`, ranked.
  - `status`: `open` (default, at least one open item), `done` (no open items), `dismissed` (at least one dismissed item), `all`.
  - A bad `status` or `category` is 422.

- `GET /suggestions/{id}?status=&page=&limit=` →

  ```
  { suggestion: SuggestionOut, why: string, fix: string,
    items: [{ target, target_kind: "page" | "site", status: "open" | "done" | "dismissed",
              evidence: object, first_seen, last_seen, resolved_at | null }] }
  ```

  Paged over items, sorted by target. `status` defaults to all.

- `PATCH /suggestions/{id}` with `{ "status": "open" | "done" | "dismissed", "targets"?: string[] }` → `{ changed: int }`. Without `targets` it changes every item. An unknown status or an empty `targets` list is 422.

## Integrations

- `GET /integrations` → what the server is set up with. It never returns a key, secret or client id.

  ```
  { secret_key_set: bool,
    google: { configured: bool },
    engines: [{ engine: "claude" | "chatgpt" | "perplexity" | "gemini", configured: bool, model: string }] }
  ```

  `engines` always has the four entries in that order. An engine is `configured` when its API key is set in the server's environment.

## Keywords

`Keyword = { id, keyword, target_url: string | null, landing_url: string | null, landing_source: "set" | "search_console" | "best_match" | "home" | null, position: number | null, clicks: int | null, impressions: int | null }`

A keyword is a word or phrase the site wants to be found for. `target_url` is the page the person chose for it. `landing_url` is the page the checks judge it on, picked from the latest completed crawl: the chosen page when it was crawled (`set`), else the crawled page Search Console shows most for that query (`search_console`), else the crawled page whose title, main heading and description hold the most of the keyword's words (`best_match`), else the home page (`home`). Both are `null` before the first completed crawl. `position`, `clicks` and `impressions` come from Search Console, last 28 days, and are `null` until it is connected.

- `GET /sites/{id}/keywords` → `Keyword[]`, oldest first, no meta
- `POST /sites/{id}/keywords` with `{ "keyword": string, "target_url"?: string }` → 201 `Keyword`. The keyword is trimmed and its spaces collapsed. `target_url` may be a web address on the site or a path such as `/pricing`; blank means none.
  - 422 for an empty keyword, one over 100 characters, one with no letter or number, or a `target_url` that is not on the site.
  - 409 for a duplicate (case-insensitive) and 409 `"A site can have at most 50 keywords."`
- `PATCH /keywords/{id}` with `{ "target_url": string | null }` → `Keyword`. `null` clears it. Same 422 rule.
- `DELETE /keywords/{id}` → `{ deleted: true }`

Changing keywords does not re-run checks. The next crawl does.

## Checks

- `GET /sites/{id}/checks` → every check Margincite makes, in catalog order:

  ```
  { crawl_id: uuid | null,
    checks: [{ check_id, title, category: "technical" | "ai_readiness" | "content",
               status: "passed" | "failed" | "not_run", open: int, reason: string | null }] }
  ```

  `crawl_id` is the latest completed crawl. A check is `not_run`, with a plain `reason`, when the site lacks what it needs (target keywords, Search Console data, an AI visibility run) or has no completed crawl yet. Otherwise it is `failed` when it has open items (`open` counts them) and `passed` when it has none. A dismissed item is not open. `not_run` checks have `open` 0 and are left out of the site's score.
