# VPN Radar / 机场雷达

A lightweight, self-hostable directory intelligence dashboard, with an editorial visual design. No runtime AI API, database, paid service or subscription credentials.

## Run locally

```sh
python -m http.server 8000 --directory dist
```

Open http://localhost:8000. No build or package installation required.

## Data

- `dist/catalog.json`: initial third-party directory catalog. Records preserve competing reports; unknown details remain unknown. Not a verified node test.
- `dist/source-status.json`: status and fingerprints of public directory pages from GitHub Actions. Page reachability is not VPN availability; content changes can also be unrelated to provider changes.
- Watchlist selections stay in browser local storage. Defaults are two illustrative providers, not connected accounts.

## GitHub Actions

`.github/workflows/source-monitor.yml` is scheduled twice daily (UTC) and can also be run manually. It checks only public directory pages, takes bounded samples, and commits observations. No paid AI call is made. Private-repository GitHub Actions minutes count against the account quota; check billing before increasing frequency. The first release does not automatically discover new providers, parse changing plans or test proxy nodes.

## Deployment

The `dist/` folder is static and portable. For a private repository, the first demo is hosted separately; GitHub Pages is intentionally not enabled. To deploy elsewhere, serve the directory as static files. The ChatGPT Site snapshot is separate from GitHub updates. A future deployment pipeline can connect the two once a supported hosting approach is selected.

## Roadmap

1. Directory UI, search, filters, details, watchlist, CSV export and source monitoring.
2. Source-specific adapters, deduplication, evidence and change history.
3. Optional authorized node monitoring, regional tests and alerting. No login, subscribe or purchase without authorization.
