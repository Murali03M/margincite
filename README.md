<img src="assets/icon.svg" width="64" height="64" alt="">

# SEO/geo

Created in [T3 Code](https://t3.codes).

## Margincite

- `backend/` is the API and crawler (Rust). See `backend/API.md`.
- `web/` is the web app (React). See `web/README.md`.
- `landing/` is the public landing page. See `landing/README.md`.

To run the backend and the web app together, copy `backend/.env.example` to `backend/.env`, then run `scripts/dev.sh`. Open http://localhost:5174 and sign in with the token from `DEV_API_TOKENS`.
