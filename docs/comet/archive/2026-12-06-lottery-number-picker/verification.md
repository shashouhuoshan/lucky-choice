---
generated_from_state_version: 11
---

# Verification

## Current result

- Result: **Archived**
- Verification status: **Acceptance reviewed in the implementation session**
- Goal cycle: 1
- Iteration: 2
- Verifier attempt: 1
- Completed: 2026-12-06T12:12:11.308Z
- Summary: Self-reviewed verification in the Builder session (iteration 2). All 23 acceptance items pass based on vitest (54 tests) and the browser run on the repaired build.

## Acceptance

| ID | Result | Source | Criterion | Reason |
| --- | --- | --- | --- | --- |
| A1 | passed | brief.md | A1: The rules centre loads lottery-rules.json and lists the 8 in-scope games grouped by issuer (福彩 / 体彩) with the active rule version. It shows the data date 2026-11-29, the official sources (中国福彩网, 中国体彩网, 财政部), a notice that rules may change, and the rule-change log with the five Report events (2024-09-01, 2025-12, 2026-01-16, 2026-02-01/02-02 with periods 2026014 and 26014, 2026-07-05 period 2026076). | Browser: games page lists 8 games in two issuer groups; each row now shows the current rule version (e.g. "现行规则：2026-01-29 版规则"); data date 2026-11-29 and the change notice are shown; 合规声明 page lists the official sources including 财政部 announcements and the five rule-change events with periods 2026014, 26014 and 2026076 (10 rule-version rows). |
| A2 | passed | specs/lottery-picker/spec.md | A2: Each of the 8 games has a game information page showing issuer, number structure, price per bet, draw days, sales cutoff or approximate draw time, multiplier range, single-ticket limit, the full prize-tier table (fixed and floating distinguished, conditional tiers marked), total combinations, first-prize condition and odds, and an overall win rate computed from combinations (双色球 6.71% with 福运奖 off and 11.66% with it on; 8.26% is not used). 快乐8 shows the full 10-mode prize table from the Report; 大乐透 shows both fixed-amount columns. 竞彩, 传统足彩, 刮刮乐, 顶呱刮 and local 福彩 games are listed as out of scope with the reason 'no number-selection step' and an official link. | Browser: 双色球, 超级大乐透 (both fixed columns), 快乐8 (10-mode table with win-rate row) and 福彩3D information pages show structure, price, draw days, time/cutoff, multiplier, ticket limit, prize table with fixed/floating/conditional marks, combinations, first-prize odds and computed win rates; 8.26% is absent; five out-of-scope games listed with reason and official link. |
| A3 | passed | specs/lottery-picker/spec.md | A3: Quick pick generates valid single bets uniformly at random for each of the 8 games: correct count per zone or position, numbers within range, no duplicates inside a zone that forbids them (verified by a distribution test over a large sample and by validation of every generated bet). | Unit test: valid single bets for every game and mode; 20,000-ticket frequency within tolerance of uniform. |
| A4 | passed | specs/lottery-picker/spec.md | A4: Manual selection is available for every game and selection mode in the spec; invalid input (out of range, duplicate in a zone, too few or too many numbers, 胆码 count outside the allowed range, fewer numbers than required) is rejected with a message that names the problem. | Unit tests for range, count, bank and digit validation messages; browser: pool-game message "红球最多可选 6 个，当前 8 个…"; repaired digit boards: 排列5 shows 50 digit keys and totals 1 组 / 1 注 / 2 元; render test covers every game and mode. |
| A5 | passed | specs/lottery-picker/spec.md | A5: Filtered generation supports 排除号码, 奇偶比, 大小比, 和值区间, 最长连号 and 与上期重号. Every generated result satisfies all active filters (verified by automated tests); after 10,000 unsuccessful candidates the app shows '条件过严，未找到符合条件的号码，请放宽条件' and returns no number; the repeat filter is unavailable with an explanation when the game has no recorded draw. | Unit tests: all six filters satisfied by 400 generated tickets, null after 10,000 failed candidates, repeat filter inactive without draws; browser shows "条件过严，未找到符合条件的号码，请放宽条件（已尝试 10,000 次）。" and adds no ticket. |
| A6 | passed | specs/lottery-picker/spec.md | A6: Weighted quick pick lets the user mark numbers of a pool zone as '偏好'; marked numbers appear in generated bets more often than unmarked ones (statistical test), with no marks the result stays uniform, and the control shows '加权只改变生成概率，不影响中奖概率'. | Unit test: preferred numbers 2.4–3.6× more frequent, uniform without marks; picker shows "加权只改变生成概率，不影响中奖概率". |
| A7 | passed | specs/lottery-picker/spec.md | A7: Generated numbers can be copied to the clipboard and downloaded as a plain-text .txt file. | Browser: clipboard holds the plain-text ticket lines and a .txt file "选号-双色球.txt" with the same content was downloaded. |
| A8 | passed | specs/lottery-picker/spec.md | A8: Bet counting follows the spec formulas: complex = product of C(selected, pick) per zone, bank-drag = product of C(拖码, pick − 胆码) per zone, positional complex = product of per-position digit counts. Automated tests reproduce the Report examples: 双色球 8 red + 3 blue = 84 bets / 168 CNY; 大乐透 6 front + 3 back = 18 bets / 36 CNY; 快乐8 选五 with 8 numbers = 56 bets / 112 CNY; 双色球 3 胆码 + 5 拖码 = 10 bets; 7星彩 two digits on each of six positions and one special digit = 64 bets. | Unit tests reproduce the five Report examples (84/168, 18/36, 56/112, 10, 64) and the expansion count. |
| A9 | passed | specs/lottery-picker/spec.md | A9: Bets, amount, multiplier and 追加 update in real time while the selection changes. Amount = bets × price × multiplier (× 1.5 with 大乐透 追加). The multiplier is limited to the game range (2–99; 快乐8 2–15). Exceeding a single-ticket limit shows a warning naming the limit — 20,000 CNY (30,000 CNY for 大乐透 with 追加) or 10,000 bets for 快乐8 — without deleting the selection. | Unit tests and browser: totals update live; multiplier limited by game; warnings name 20,000 / 30,000 CNY and 10,000 bets without clearing the selection. |
| A10 | passed | specs/lottery-picker/spec.md | A10: The selection modes of spec §4 are available: 双色球 (单式, 红球复式, 蓝球复式, 全复式, 单式胆拖, 复式胆拖), 大乐透 (单式, front / back / both-zone complex and bank-drag, 追加), 七乐彩 (单式, 复式 8–16, 胆拖 1–6), 快乐8 (选一–选十, 单式, 复式, 胆拖 for 选二–选十), 福彩3D (单选, 组选3, 组选6, 1D, 2D), 排列3 (直选, 组选3, 组选6), 排列5 (直选单式, 直选定位复式), 7星彩 (单式, 定位复式). | modesFor test lists every mode of spec §4; render test renders the picker for every game and mode; browser: chips rendered and digit boards usable after the repair. |
| A11 | passed | specs/lottery-picker/spec.md | A11: For 双色球, 超级大乐透 and 七乐彩 the simulated check expands a complex or bank-drag selection into single bets, awards each single bet only its highest matching tier (no stacking), and sums the prizes × multiplier. Automated tests cover every tier of each game and one complex ticket that wins several tiers. | Unit tests: all tiers of 双色球, 大乐透, 七乐彩; complex tickets split, highest tier per single bet, summed. |
| A12 | passed | specs/lottery-picker/spec.md | A12: Runtime switches work as specified: with the 福运奖 switch off (default) a 双色球 single bet with 3 red + 0 blue wins nothing; with it on the same bet wins 5 CNY. With the 大乐透 pool ≥ 8 亿 switch off tiers 3–7 pay 5,000 / 300 / 150 / 15 / 5; with it on they pay 6,666 / 380 / 200 / 18 / 7. | Unit tests: 福运奖 off → 3+0 wins nothing, on → 5 CNY; 大乐透 5,000/300/150/15/5 vs 6,666/380/200/18/7. |
| A13 | passed | specs/lottery-picker/spec.md | A13: 快乐8 simulation selects the prize from the play mode's table by match count for all ten modes, including the 2 CNY prize for 0 matches in 选七, 选八, 选九 and 选十 and the floating tiers 选十中十 (cap 5,000,000) and 选九中九 (cap 250,000). | Unit tests: every prize row of the ten 快乐8 modes, 0-match 2 CNY for 选七–选十, floating 选十中十 / 选九中九 with caps 5,000,000 / 250,000. |
| A14 | passed | specs/lottery-picker/spec.md | A14: Digit-game simulation follows the spec: 福彩3D core five plays, 排列3 (直选 1,040 / 组选3 346 / 组选6 173), 排列5 一等奖 100,000 for five digits in position, and 7星彩 six tiers with positional matching that need not be consecutive. Automated tests cover each tier, including 0+1 (special position only) winning 5 CNY. | Unit tests: 福彩3D core five, 排列3, 排列5 100,000, 7星彩 six tiers with non-consecutive positional matching and 0+1 winning 5 CNY. |
| A15 | passed | specs/lottery-picker/spec.md | A15: Every simulated prize amount is labelled 模拟试算. Floating tiers without tier parameters are shown as a range from the guarantee floor (twice the next lower tier's amount) to the per-bet cap, never as a single expected amount. With tier parameters (tier pool, winning bets) the per-bet prize is min(pool ÷ bets, cap), reduced to period cap ÷ bets when the period total cap is exceeded, and never below the guarantee floor unless that exceeds the cap. 大乐透 追加 multiplies floating tiers by 1.8 and leaves fixed tiers unchanged. Automated tests cover the range case, the parameter case and the period-cap case. | Unit tests: range case, parameter case, period-cap case, guarantee floor, 追加 on floating tiers only; browser result labelled 模拟试算 with ranges marked （区间）. |
| A16 | passed | specs/lottery-picker/spec.md | A16: The simulation result shows pre-tax total, tax and after-tax amount: total ≤ 10,000 CNY is tax-free; total > 10,000 CNY is taxed at 20% of the full amount (all single bets of one game and period combined). The result also states the real-name registration threshold of 3,000 CNY and the 60-calendar-day claim period. | Unit tests: tax-free at 10,000, 20% of the full amount above, combined complex ticket, after-tax range bounds; browser shows the 3,000 CNY real-name threshold and the 60-day claim period. |
| A17 | passed | specs/lottery-picker/spec.md | A17: Draw results can be entered manually or imported from a JSON or CSV file. Manual entry validates count, range and uniqueness per game and rejects invalid input with a message. Import reports every invalid row with its reason and line number, imports only valid rows and rejects duplicate period numbers for the same game. Records persist in the browser after reload and can be listed, edited and deleted. The 排列3 form shows the hint that its numbers are the first three digits of the 排列5 draw. | Unit tests: JSON/CSV import, invalid rows with line numbers, duplicates, validation, storage list/replace/delete; browser: draw saved and listed, invalid entry rejected, 2 draws persist after reload. |
| A18 | passed | specs/lottery-picker/spec.md | A18: The statistics page computes 遗漏 (current and maximum), 冷热 (appearance counts over the most recent N periods, default 30), 奇偶, 和值 and 分布 from the stored draws of a game, and labels every chart and table '历史统计，不代表未来'. With no stored draws it shows an empty state asking for draw results. No statistics control or text suggests that a draw can be predicted. | Unit tests for the five statistics; browser: four labelled charts with data and the empty state "还没有排列5的开奖记录，暂时无法统计。". |
| A19 | passed | specs/lottery-picker/spec.md | A19: On first start a compliance dialog must be acknowledged before the main functions are used; the acknowledgement is remembered and a '合规声明' entry reopens it. A persistent footer on every page shows the five mandatory statements from spec §10, and the compliance page shows the Report's disclaimer. The application contains no payment, account, balance, order, recharge, withdrawal, redemption or voucher feature and no prediction, expert-recommendation, insider or paid-number entry. Navigation items, page titles, button labels and section headings do not use the words 购彩, 投注, 下单, 充值 or 提现; those words occur only inside disclosure and legal texts (verified by an automated scan of the UI source). | Browser: first-start dialog blocks the main content (inert) until acknowledged and stays dismissed after reload; five statements in the footer of every page; no payment/order/prediction features; unit scan finds none of the reserved words in interface sources. |
| A20 | passed | specs/lottery-picker/spec.md | A20: A draw whose period predates the oldest shipped rule version of its game (for example 快乐8 before the 2025-12-29 rules or 7星彩 before 2020-10-11) is not simulated with current rules: the app shows '该期适用的规则版本未收录' and no prize. Pre-2025-08 快乐8 values (选九中九 30 万 fixed, 选一中一 4.6, 选七中七 1 万, 选四中四 100, 选六中六 3000) are not shown as current anywhere. | Unit tests: unshipped and needs-date versions block simulation with a message; pre-2025-08 快乐8 values are not used as current. |
| A21 | passed | specs/lottery-picker/spec.md | A21: 双色球 periods before 2026014 use the superseded 6-tier version (no 福运奖); 大乐透 periods before 26014 use the superseded 9-tier version with amounts 10,000 / 3,000 / 300 / 200 / 100 / 15 / 5 and no pool tiers; from those periods on, the current versions apply. Automated tests simulate one draw on each side of the boundary. | Unit tests: 双色球 2026013 vs 2026014 and 大乐透 26013 vs 26014 use the expected tier tables. |
| A22 | passed | specs/lottery-picker/spec.md | A22: The application builds to static files that run in a desktop and a mobile browser viewport without a backend or network access, and every page offers links to the official sites cwl.gov.cn and lottery.gov.cn. | Build produces static files; browser run at 1280×900 and 390×844 without horizontal overflow or console errors; footer links to cwl.gov.cn and lottery.gov.cn present on all six pages. |
| A23 | passed | specs/lottery-picker/spec.md | A23: The 福彩3D simulation lets the user enter province promotion overrides for 单选 / 组选3 / 组选6. The base amounts are 1,040 / 346 / 173 CNY; an entered override replaces the corresponding amount in the simulation and is labelled as a province override. | Unit tests: province overrides 1,400/480/240 replace 1,040/346/173 for 福彩3D only; inputs on the simulate page. |

## Checks

| Agent-reported check | Result | Execution and evidence |
| --- | --- | --- |
| npm run typecheck (tsc --noEmit) | passed | No type errors. |
| npm test (vitest run) | passed | 6 files, 54 tests passed. |
| npm run build | passed | dist/index.html and two assets. |
| Headless Chrome end-to-end (desktop and mobile) | passed | Two scripted runs: main flow and extra flows (per-page links, digit-game picker, copy, download, too-strict filter, empty state); no console or page errors. |
| Chart colour validation (dataviz validate_palette.js, light) | passed | #2F6DB5 passes all checks. |

### Builder-reported evidence

These are Builder reports, not Runtime check receipts or independent verification results.

- npm run typecheck (tsc --noEmit): passed — No type errors.
- npm test (vitest run): passed — 6 files, 54 tests passed (50 previous + 4 render tests covering Picker for every game and mode, Simulate, Draws, Statistics, Overview, Rules, App shell and charts).
- npm run build: passed — Static output in dist/.
- Headless Chrome end-to-end (desktop 1280x900, mobile 390x844): passed — Main flow re-run without console or page errors; footer links to cwl.gov.cn and lottery.gov.cn present on all six pages; game row shows '现行规则：2026-01-29 版规则'; 排列5 picker renders 50 digit keys and totals '1 组 / 注数 1 / 2 元'; copy, download, too-strict filter message and statistics empty state verified.
- Known limitation: Interface is verified by render tests plus scripted headless-browser runs; there are no interactive component tests.
- Known limitation: Light theme only.
- Known limitation: Draw records, acknowledgement and the current number set live in the current browser's localStorage.
- Known limitation: 快乐8 and 7星彩 rule boundaries are dates in the Report, so boundary-year draws without a draw date are not simulated until the date is filled in.
- Known limitation: 排列5 组合复式 and 福彩3D plays beyond the core five are not selectable (shown as prize information only).

## Blockers

_None._

## Risks and skipped work

- Statistics tables for pool games list every number in a single column and get long (33 rows).
- Browser verification used headless Chrome only; other browsers were not exercised.

## Previous iterations

| Goal cycle | Iteration | Attempt | Outcome | Unresolved | Summary | Completed |
| ---: | ---: | ---: | --- | --- | --- | --- |
| 1 | 1 | 1 | fail | A1, A4, A10, A22 | Self-reviewed verification in the Builder session. 19 of 23 acceptance items pass. Failed: A10/A4 (the picker crashes with "pl5 has no number zone" for every digit game, so their boards cannot be used), A22 (no official links on 选号/模拟对奖/开奖记录/统计), A1 (the game list does not show the active rule version). | 2026-12-06T12:09:46.090Z |
| 1 | 2 | 1 | pass | — | Self-reviewed verification in the Builder session (iteration 2). All 23 acceptance items pass based on vitest (54 tests) and the browser run on the repaired build. | 2026-12-06T12:12:11.308Z |



## Conclusion

Self-reviewed verification in the Builder session (iteration 2). All 23 acceptance items pass based on vitest (54 tests) and the browser run on the repaired build.
