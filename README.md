# Token Radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar)

[![rank](https://make.fun/badge/token-radar-01/Snowdeth/token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar)

[![reward](https://make.fun/badge/token-radar-01/Snowdeth/token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar)

An entry for make.fun's **token launch radar** bounty: a radar of protocols that record no token,
ranked by an implied value, with a farm plan each and a page to read it on.

## What it does

`main.ts` reads the sealed snapshot at `/input/snapshot.json`, scores every pre-token protocol with the
model in `lib/model.ts`, writes the ranked board to `/output/board.json`, the page data to
`/output/data.js`, copies `dashboard/` and `screenshots/`, and writes the dossier the judge reads.

The board covers every watchlist slug — the floor, never a ceiling — and adds the best pre-token
protocols below the floor: the early rows the radar exists to find. Protocols that already trade are
kept apart and shown at their market's own value.

## The model

Implied value is one function of the snapshot's own figures, never a list of names:

```
base     = tvl_usd x 0.25
growth   = clamp(change_7d, -60, 120) per cent
maturity = 0.6 + min(age_days, 1095)/1095 x 0.4     (unknown age: 365)
spread   = 1 - 0.02 x (chains - 1)                  (a thin split across chains is worth less)
implied  = max(1, round(base x (1 + growth/100 x 0.5) x maturity x spread))
```

The page recomputes each row from the same figures and says whether it matches `board.json`, so the
code and the data are visibly one arithmetic.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input input/snapshot.json
```

Node 22.18 or later, standard library only, no network.

## Layout

- `main.ts` — the entrypoint the gate runs
- `lib/model.ts` — the scoring model and its gate checks
- `dashboard/` — the page: board, filter, per-protocol detail and farm plan, no framework
- `screenshots/` — the board, a detail view and a filtered view
- `.makefun/owner.json` — the claim wallet for this entry

MIT.
