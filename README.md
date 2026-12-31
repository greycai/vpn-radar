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
- Watchlist selections stay in browser local storage. New watchlists start empty; existing browser-local favorites are preserved.

## GitHub Actions

`.github/workflows/source-monitor.yml` is scheduled twice daily (UTC) and can also be run manually. It checks only public directory pages, takes bounded samples, and commits observations. No paid AI call is made. The public repository uses standard GitHub-hosted runners; check GitHub billing before changing runner type or frequency. The first release does not automatically discover new providers, parse changing plans or test proxy nodes.

## Deployment

The public GitHub Pages site is hosted at https://metri-vanta.github.io/vpn-radar/. The Pages workflow validates and publishes only the `dist/` directory after changes to `main` or successful Directory source monitor runs, and can also be run manually. The ChatGPT Site remains a separate snapshot. No paid API or custom domain is required.

## Roadmap

1. Directory UI, search, filters, details, watchlist, CSV export and source monitoring.
2. Source-specific adapters, deduplication, evidence and change history.
3. Optional authorized node monitoring, regional tests and alerting. No login, subscribe or purchase without authorization.

### Filter rules

The directory supports budget bands, line, billing cycle, region, monthly traffic, source count, and price sorting. Actual monthly billing is the default: annual-equivalent prices, prepaid traffic bundles, unknown pricing and non-CNY quotes must not be presented as monthly billing. Switch to effective monthly cost to include explicitly identifiable prepaid recurring cycles. Budget and monthly traffic must match the same quoted plan. Source records remain third-party reports, not verified provider prices. New watchlists start empty; explicitly saved local favorites are preserved.

Run normalization tests: `node tests/filters.test.cjs`.

### Operating history and evidence indicators

Operating years are approximate year differences from reported founding dates, not confirmed launch dates. When reported years disagree, show the range and use the latest year for conservative ranking. In each CNY price band, benchmark candidates have at least five estimated years, at least two directory sources, and an age in the top quarter among at least four price-comparable providers with year evidence (ties included). This is a candidate screen, not independently confirmed market leadership. The recommendation index is a transparent evidence score: up to 40 history points (5/year, capped), 30 source-count points (10/source, capped), 20 price points (15 for multi-period equivalents), 10 for known plan traffic. No score without a reported year and comparable price; speed, uptime, and security are not measured.

Run evidence tests: `node tests/quality.test.cjs`.

### Quality-led recommendation index (v4)

Deep profiles have separately attributed user opinions, current/reference plan tables by billing cycle, historical price evidence, and explicitly cited network/monitoring records. For structured profiles, only the new plan table feeds price filters; older conflicting prices are preserved as history. Prepaid data is total traffic, never monthly traffic. No payment was made or account inspected.

Recommendation score: operating history 20 (4 points per conservative estimated year, capped), stability 35 (0–5 evidence-based outcome tier ×7), network performance 25 (0–5 tier ×5), compatible third-party clients + target countries 10, payment price transparency/flexibility 10 (5 known price, 5 flexible monthly or usage-based option). Stability tier 5 requires compelling repeated multi-period good outcomes without meaningful known broad failures; tier 4 means repeated favorable evidence with limitations; 3 means mixed or incomplete repeated samples, 2 limited mixed samples, 1 material documented problems, 0 documented severe problems. Network tier 5 requires strong repeatable multi-region results; tier 4 mostly strong with limitations; 3 positive multi-location signals but incomplete current measurements; tier 2 limited/mixed single tests; 1 mostly weak documented performance; 0 severe documented performance. The tiers are editorial assessments of attributed observations, not measurements by VPN Radar. Unknown quality remains unscored. Old coverage score may appear as a secondary '资料分' and is not used in quality ranking. A quality benchmark candidate requires ≥5 years, stability and network tiers ≥4; the historical relative price-band benchmark is no longer displayed or used as a filter. Personal endorsements are shown without altering the score.

`node tests/filters.test.cjs && node tests/quality.test.cjs`

### Evidence audit and labels (v5)

The dedicated label column replaces the relative price-band benchmark. User endorsements are distinct from editorial quality candidates and operating age. All catalog records undergo field-level audit; this is not independent performance testing. New cited profiles preserve dated third-party evidence and risks. Records without sufficient evidence remain unscored. To merge reviewed research, run `python scripts/audit_catalog.py --date YYYY-MM-DD research.json ...`. The source monitor does not automatically perform deep assessments.

### Catalog-wide review (2026-12-31)

All 478 existing entries received a review record. Original sources for 472 entries were retrieved; five new detailed profiles and three enhanced existing profiles are included. `review` distinguishes initial directory-based assessment from deep-profile review. `webStatus` and `httpProbe` are attributed third-party website observations, not proxy node tests. Risk alerts are provisional and suppress the recommendation score without deleting historical evidence. Review dates are retrieval/review dates; dated observations preserve their original dates. Structured GiB traffic is converted to decimal GB for filtering, while plan quotes retain their original unit. No subscriptions, logins or node tests were performed.
