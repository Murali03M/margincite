<img src="assets/icon.svg" width="64" height="64" alt="">

# SEO/geo

Created in [T3 Code](https://t3.codes).

## Margincite

- `backend/` is the API and crawler (Rust). See `backend/API.md`.
- `web/` is the web app (React). See `web/README.md`.
- `landing/` is the public landing page. See `landing/README.md`.

To run the backend and the web app together, copy `backend/.env.example` to `backend/.env`, then run `scripts/dev.sh`. Open http://localhost:5174 and sign in with the token from `DEV_API_TOKENS`.

### Google Search Console (optional)

Connecting Search Console adds organic traffic, keyword positions, Visibility and three more checks. Without it everything else works and those numbers say how to get them. Each site connects on its own, from its Connections screen.

1. Generate the key that encrypts stored tokens and put it in `backend/.env`: `MARGINCITE_SECRET_KEY=$(openssl rand -base64 32)`.
2. In the [Google Cloud console](https://console.cloud.google.com/), create a project (or pick one).
3. Open **APIs & Services > Library**, find **Google Search Console API** and click **Enable**.
4. Open **APIs & Services > OAuth consent screen** (Google Auth platform). Choose **External**, fill in the app name and your email, and add the scope `https://www.googleapis.com/auth/webmasters.readonly`.
5. While the app is in **Testing**, add your own Google account under **Test users**. Only test users can sign in.
6. Open **Credentials > Create credentials > OAuth client ID**. Choose the type **Web application**.
7. Under **Authorized redirect URIs** add exactly `http://localhost:5174/api/v1/oauth/google/callback`. It is `PUBLIC_BASE_URL` plus `/api/v1/oauth/google/callback`; change `PUBLIC_BASE_URL` if the app lives elsewhere, and register that address instead.
8. Copy the client ID and client secret into `backend/.env` as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, then restart the backend.
9. In the app, open a site's Connections screen, choose **Connect Google Search Console**, approve access and pick the property. The first sync starts at once and then runs daily and after every crawl.

Google limits refresh tokens for apps whose consent screen is in **Testing** to about 7 days. When one expires the connection shows **needs reconnecting**; connect again and the property is kept. Moving the consent screen to **In production** avoids the weekly reconnect.

The client ID and secret and the encrypted token never leave the server: no endpoint returns them and they are not logged.

### Bing Webmaster Tools backlinks (optional)

Connecting Bing adds the Backlinks number: how many links point at the site, how many pages they point at, and the most linked pages. It needs only `MARGINCITE_SECRET_KEY` (step 1 above); the API key is pasted into the app, not into `backend/.env`.

1. Add and verify the site in [Bing Webmaster Tools](https://www.bing.com/webmasters).
2. In Bing Webmaster Tools open **Settings**, then **API access**, and generate an API key.
3. Connect with `PUT /api/v1/sites/{id}/integrations/bing` and `{ "api_key": "...", "site_url": "https://example.com/" }` (the address exactly as Bing lists it). The web app does not have a Bing screen yet. The first sync starts at once and then runs weekly.

The key is stored encrypted, is never returned by any endpoint and is not logged. If Bing stops accepting it the connection shows **needs reconnecting**; paste a new key.

### AI visibility (optional)

AI Visibility and Mentions show how often AI assistants mention or cite the site when asked the questions your customers ask. It works with any one of four engines; each is optional and is turned on by a key in `backend/.env`:

| Engine | Key | Model setting (default) |
|---|---|---|
| Claude | `ANTHROPIC_API_KEY` | `CLAUDE_MODEL` (`claude-opus-5-5`) |
| ChatGPT | `OPENAI_API_KEY` | `OPENAI_MODEL` (`gpt-5.6`) |
| Perplexity | `PERPLEXITY_API_KEY` | `PERPLEXITY_MODEL` (`sonar`) |
| Gemini | `GEMINI_API_KEY` | `GEMINI_MODEL` (`gemini-3.5-flash`) |

Restart the backend after changing them. The keys stay on the server: they are not stored in the database, not returned by any endpoint and not logged. Question suggestions use Claude, so they need `ANTHROPIC_API_KEY`.

Then add the questions (up to 25 per site, 10 to 300 characters) and the brand name, aliases and competitor domains to look for, and start a run (`POST /api/v1/sites/{id}/ai/runs`; the web app does not have a screen for it yet). A site can start 3 runs a day; once it has questions and an engine, a run also happens every week.

**What a run costs.** A run sends one request per question per engine: questions × engines requests, for example 10 questions on 4 engines is 40 requests. You pay each provider at its own rates for the tokens. Claude answers use web search, which Anthropic bills at $10 per 1,000 searches on top of tokens, and a Claude answer may search up to 5 times (so 10 questions can add up to about $0.50 of search). Keep a small set of questions while you are trying it out, and leave out any engine you do not need.
