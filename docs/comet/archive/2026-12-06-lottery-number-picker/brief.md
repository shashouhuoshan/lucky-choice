# Outcome

Build a **purely local lottery number-picking web application** ("彩票选号应用") for the Chinese 福彩 / 体彩 number games, derived from `中国彩票体系深度研究报告.html` (the "Report") and its companion data file `lottery-rules.json` (the "Rules Config").

The application is a random-number + combinatorics + information tool. It lets a user pick or generate numbers for the 8 national number-type games, expand complex / bank-drag (复式 / 胆拖) selections, count bets and cost, check numbers against draw results the user enters, simulate prizes with explicit "模拟试算" labeling, show historical statistics labelled as non-predictive, and display rule information with the mandatory compliance disclosures. It never sells lottery tickets, never predicts winning numbers, and never handles money.

# Original request

`@中国彩票体系深度研究报告.html "根据中国彩票体系深度研究报告创建彩票选号应用"`

# Scope

## Coverage boundary

Source-document full-coverage mode applies: the user supplied the Report as the requirements source and did not limit the scope, so the **coverage boundary is the entire Report (all 8 chapters, 00–08)** plus one necessary dependency that the Report itself designates as the app's data source: **`lottery-rules.json`** (complete file).

Items outside the boundary: none. Items in the boundary are classified as `covered`, `background`, `non-goal` or `superseded` below; only `covered` items require implementation.

Interpretation used inside the boundary:

- Chapter 7 ("选号 App 设计指南") is the direct product requirement (features, data model, algorithms, pitfalls).
- Chapters 1, 5, 6 and the per-game rule tables in 3–4 are requirements for compliance behavior, rule content and engine logic.
- Fund-allocation ratios, KPI cards, table of contents, deliverable description and footer are `background`: they explain the Report but are not behaviors of the picker.
- User decision Q2 (P0 + P1) places the Report's P2 modules — draw reminders, 60-day claim countdown, number favourites / 守号 / notes and the rules encyclopedia — outside this version. Their source items remain mapped to the parts that are in scope.

## Source coverage

Both source files were read completely (`complete`).

| Source item and location | Read status | Content to preserve | Spec location | Acceptance ID | Coverage status | Reason or replacement |
| --- | --- | --- | --- | --- | --- | --- |
| S1: Hero, lede + metarow ("数据时点 2026-11-29", "附带交付 lottery-rules.json") | complete | Show the rule data-as-of date; use `lottery-rules.json` as the rule data source | spec §2, §3 | A1 | covered | Current requirement |
| S2: §0 card ① "规则不是静态的，必须版本化" | complete | Rule config carries an effective period; a draw uses the rule version of its period, never current rules | spec §3 | A1, A22 | covered | Current requirement |
| S3: §0 card ② "奖金是动态的" | complete | Floating prizes and pool-dependent amounts are runtime parameters, not hard-coded | spec §7 | A12, A15 | covered | Current requirement |
| S4: §0 card ③ "合规是产品第一约束" | complete | No ordering, payment, recharge, redemption or settlement; purely local tool | spec §1, §10 | A19 | covered | Current requirement |
| S5: §0 card ④ ""预测"是虚假命题" | complete | No prediction claims; history is shown only as labelled statistics | spec §9, §10 | A18, A19 | covered | Current requirement |
| S6: §0 warning callout "本报告的定位边界" | complete | App states it is not betting advice and is not for lottery sales | spec §10 | A19 | covered | Current requirement |
| S7: §0 KPI cards (2/4/13, 2026.02, 1 亿, 50%–73%) | complete | Return-rate range 50%–73% reused by the rational-play disclosure | spec §10 | — | background | Explanatory figures; the 50%–73% figure is delivered through S12 |
| S8: §0 table of contents | complete | — | — | — | background | Report navigation, not product behavior |
| S9: §1 danger callout "所有网上购彩 App 都属于非法" (legal basis) | complete | Legal basis for the prohibitions | — | — | background | Explains S10; no separate behavior |
| S10: §1 "✕ 绝对不可做" list (7 items) | complete | No online sale / proxy purchase / recharge; no in-app order, payment or valid ticket; no online redemption, withdrawal, settlement; no paid prediction / insider / expert service; no inducement wording; no online order taking for shops; no service to minors | spec §10 | A19 | covered | Current requirement (prohibitions) |
| S11: §1 "✓ 可以做的工具能力" list (7 items) | complete | Local quick-pick / filter pick / bank-drag & complex generation; bet-count, multiplier and amount calculation; complex/bank-drag split into single bets; draw results and statistics (labelled); local simulated judgement and prize estimate (labelled); official-channel links | spec §4–§9 | A3–A18, A21 | covered | Draw reminders and claim-deadline reminders are P2 (excluded by Q2); the 60-day rule itself is shown as text (S13) |
| S12: §1 "必备的界面声明" (5 pills) | complete | Five mandatory disclosures on a persistent footer | spec §10 | A19 | covered | Current requirement |
| S13: §1 table "兑奖与税务" (6 rows) | complete | 60 calendar days; 20% tax on 偶然所得; ≤ 10,000 CNY exempt, > 10,000 CNY taxed on the full amount; one win = same person + period + game combined; real-name registration above 3,000 CNY; minors | spec §7 (tax in §10) | A16 | covered | Current requirement |
| S14: §1 small note "历史文本提示" (七乐彩 30 vs 60 days) | complete | Use 60 days + the 2024 announcement uniformly | spec §10 | A16 | covered | Replaces the old 30-day text |
| S15: §2 cards "福彩体系 / 体彩体系" (cwl.gov.cn, lottery.gov.cn) | complete | Games grouped by issuer; official site link per issuer | spec §2, §8 | A1, A21 | covered | Current requirement |
| S16: §2 "四大玩法机理" (4 cards) | complete | Only 乐透型 and 数字型 games have selectable numbers; 竞猜型 and 即开型 do not | spec §2 | A2 | covered | Basis of Q3 |
| S17: §2 table "资金分配" | complete | — | — | — | background | Explanatory ratios; the rules encyclopedia is P2 (excluded by Q2) |
| S18: §2 table "开奖日历" | complete | Draw days, approximate draw times and sales cutoffs per game | spec §2 | A2 | covered | Shown as game information |
| S19: §2 small note (排列3 = 排列5 前三位; 休市) | complete | 排列3 numbers are the first three digits of the 排列5 draw | spec §8 | A17 | covered | Entry hint |
| S20: §3 双色球 header/meta | complete | 2 CNY; 周二/四/日; new rules from 2026-02-01 | spec §2, §3 | A2 | covered | Current requirement |
| S21: §3 双色球 "投注方式" | complete | 单式; 红球复式 (≥ 7); 蓝球复式 (≥ 2); 全复式; 单式胆拖 (1–5 胆码); 复式胆拖; multiplier 2–99; ticket ≤ 20,000 CNY | spec §4, §5 | A8, A9 | covered | Current requirement |
| S22: §3 双色球 prize table (7 tiers) | complete | Seven tiers with conditions and amounts | spec §6 | A11, A12 | covered | Current requirement |
| S23: §3 双色球 info callout "一等奖为何能到 1000 万" | complete | First-prize per-bet cap 10,000,000 | spec §7 | A15 | covered | Runtime range parameter |
| S24: §3 双色球 warning callout "福运奖当前未执行" | complete | 福运奖 is a dynamic switch (≥ 15 亿 start, < 3 亿 stop); currently off | spec §6, §7 | A12 | covered | Current requirement |
| S25: §3 双色球 "其他机制" | complete | Highest tier only per single bet; complex tickets split; guarantee; period caps | spec §6, §7 | A11, A15 | covered | Current requirement |
| S26: §3 快乐8 header/meta | complete | 80 选 1–10; 20 drawn; daily; 2 CNY | spec §2 | A2 | covered | Current requirement |
| S27: §3 快乐8 "核心特色" | complete | 复式 for 选一–选十; 胆拖 for 选二–选十; multiplier 2–15; ≤ 10,000 bets per ticket; 0-match prize for 选七–选十 | spec §4, §5, §6 | A8, A9, A13 | covered | Current requirement |
| S28: §3 快乐8 prize table (10 modes) | complete | Full table for 选十 … 选一 and the win-rate row | spec §2, §6 | A2, A13 | covered | Current requirement |
| S29: §3 快乐8 warning callout "2025 年 12 月新规关键点" | complete | 选九中九 floating, cap 25 万; floating period cap 1 亿 | spec §3, §7 | A1, A15 | covered | Current requirement |
| S30: §3 快乐8 "版本陷阱" | complete | Pre-2025-08 values are an obsolete version and are never shown as current | spec §3 | A22 | covered | Current requirement |
| S31: §3 福彩3D header/meta | complete | 000–999; daily; 2 CNY; fixed prizes | spec §2 | A2 | covered | Current requirement |
| S32: §3 福彩3D "基础玩法" (13 plays) | complete | Core five selectable (单选, 组选3, 组选6, 1D, 2D); the other eight appear only in the prize table | spec §4 | A10 | covered | Decided by Q5 |
| S33: §3 福彩3D prize table | complete | Fixed amounts for all plays | spec §2, §6 | A14, A23 | covered | Current requirement |
| S34: §3 福彩3D "机制要点" | complete | Province-level promotion override for 单选 / 组选3 / 组选6 | spec §7 | A23 | covered | Current requirement |
| S35: §3 七乐彩 header/meta | complete | 30 选 7 + 1 special; 周一/三/五; 2 CNY | spec §2 | A2 | covered | Current requirement |
| S36: §3 七乐彩 投注方式 | complete | 复式 8–16; 胆拖 1–6 胆码; multiplier | spec §4 | A8 | covered | Current requirement |
| S37: §3 七乐彩 prize table (7 tiers) | complete | Seven tiers with conditions and amounts | spec §6 | A11 | covered | Current requirement |
| S38: §3 刮刮乐 block | complete | No number-selection step | spec §2 | — | non-goal | Listed as out of scope with the reason |
| S39: §3 small note "地方福彩玩法" | complete | Local 福彩 games not expanded by the Report | — | — | non-goal | Report: may be left out |
| S40: §4 大乐透 header/meta | complete | 35 选 5 + 12 选 2; 2 CNY + optional 1 CNY 追加; 周一/三/六 | spec §2 | A2 | covered | Current requirement |
| S41: §4 大乐透 "投注方式" | complete | Complex and bank-drag in front / back / both zones; 追加; multiplier 2–99; ticket ≤ 20,000 / 30,000 CNY | spec §4, §5 | A8, A9 | covered | Current requirement |
| S42: §4 大乐透 prize table (7 tiers, two pool tiers) | complete | Thirteen conditions in 7 tiers; two fixed-amount columns | spec §6, §7 | A12, A15 | covered | Current requirement |
| S43: §4 大乐透 info callout "新规三项核心变化" | complete | From period 26014: 7 tiers; pool ≥ 8 亿 raises tiers 3–7; period caps 1 亿 | spec §3, §7 | A1, A12 | covered | Current requirement |
| S44: §4 大乐透 "追加投注 / 旧规则对照" | complete | 追加 applies to floating tiers only at 1.8×; old 9-tier amounts | spec §3, §7 | A15, A22 | covered | Current requirement |
| S45: §4 排列3 / 排列5 prize table | complete | 直选 1,040; 组选3 346; 组选6 173; 排列5 一等奖 100,000 | spec §6 | A14 | covered | Current requirement |
| S46: §4 排列3 / 排列5 "投注方式 / 风险控制" | complete | 直选单式 and 直选定位复式; multiplier 2–99; ticket ≤ 20,000 CNY | spec §4, §5 | A10 | covered | The six 组合复式 forms are not implemented — see Assumptions |
| S47: §4 7星彩 header/meta | complete | 6 + 1 positional; 周二/五/日; 2 CNY | spec §2 | A2 | covered | Current requirement |
| S48: §4 7星彩 prize table (6 tiers) | complete | Six tiers with conditions and amounts | spec §6 | A14 | covered | Current requirement |
| S49: §4 7星彩 "2020-10-11 新规则的关键改进" | complete | Positional, not consecutive; positional complex modes; multiplier 2–99; ticket ≤ 20,000 CNY | spec §4, §5 | A10 | covered | Current requirement |
| S50: §4 竞彩足球 / 竞彩篮球 block | complete | No numbers to pick | spec §2 | — | non-goal | Decided by Q3; listed as out of scope with the reason |
| S51: §4 传统足彩 block | complete | No numbers to pick | spec §2 | — | non-goal | Decided by Q3 |
| S52: §4 顶呱刮 block | complete | No number-selection step | spec §2 | — | non-goal | Listed as out of scope with the reason |
| S53: §5 timeline (5 events) | complete | Rule-change log with the five events and period numbers | spec §3 | A1 | covered | Current requirement |
| S54: §5 table "新旧规则对照" | complete | Period-cap sharing logic; two DLT prize tables; conditional 福运奖 tier with runtime switch; 选九中九 floating | spec §3, §6, §7 | A1, A12, A15 | covered | Return-rate parameters are background (S17) |
| S55: §5 warning callout "产品层面的直接后果" | complete | Prize module is a labelled "模拟试算"; floating prizes are a range, not a definite expected amount | spec §6, §7 | A15 | covered | Current requirement |
| S56: §6 table "主力彩种总览" | complete | Per game: structure, total combinations, first-prize condition and odds, overall win rate, first-prize amount | spec §2 | A2 | covered | Game information |
| S57: §6 bar chart "整体中奖率对比" | complete | Overall win rates per game | spec §2 | A2 | covered | Game information |
| S58: §6 legend under the bar chart | complete | 福运奖 win rate: exact value 11.66%; 8.26% is not hard-coded | spec §2 | A2 | covered | Current requirement |
| S59: §6 cards "四个关键判断" | complete | Fixed vs floating; no stacking with split-then-sum; period-cap share; multiplier does not change odds; negative expected value | spec §6, §7, §10 | A11, A15, A19 | covered | Current requirement |
| S60: §7.1 功能架构 (3 layers) | complete | Local core layer, information layer and compliance isolation layer | spec §4–§10 | A3–A19 | covered | Favourites / 守号 / notes, reminders and countdown are P2 (excluded by Q2) |
| S61: §7.2 data model (`lottery-rules.json`) | complete | Read the Rules Config: zones, prize tiers, special rules, tax rule, engine hints | spec §2, §7 | A1 | covered | Current requirement |
| S62: §7.2 callout "设计要点" (4 points) | complete | Version per effective period; zones; fixed / floating / conditional tiers; dynamic parameters modelled separately | spec §3, §7 | A1, A12 | covered | Current requirement |
| S63: §7.3 code block "注数计算" | complete | Bet-count formulas and the five worked examples; amount formula | spec §5 | A8, A9 | covered | Acceptance examples |
| S64: §7.3 code block "中奖判定" | complete | Conditional filter; high-to-low tier matching; pool-tier amounts; floating estimate with period cap and guarantee; combined tax | spec §6, §7 | A11, A12, A15, A16 | covered | Current requirement |
| S65: §7.4 table "功能模块清单" (P0/P1/P2) | complete | P0 and P1 modules | spec §4–§10 | A3, A5, A7–A9, A17–A19 | covered | P2 excluded by Q2 |
| S66: §7.5 card "数据准确性" (5 pitfalls) | complete | No old rule tables as current; runtime switches; 1000 万 first prize; 选九中九 floating ≤ 25 万; 七乐彩 60 days | spec §2, §3, §7 | A2, A12, A22 | covered | Current requirement |
| S67: §7.5 card "合规与产品" (5 pitfalls) | complete | No payment / balance / voucher; reserved feature names; no prediction entry; store-review note; sources with data date and change notice | spec §3, §10 | A1, A19 | covered | Store-review note is moot for a web app (Q1) |
| S68: §7.5 danger callout "再次强调产品定位" | complete | Positioning boundary | spec §10 | A19 | covered | Overlaps S4, S10 |
| S69: §8 "一手官方来源" (12 sources) | complete | Official sources attributed with the data date | spec §3, §10 | A1 | covered | Current requirement |
| S70: §8 table "需要留意的口径冲突" (6 rows) | complete | No hard-coded 8.26%; threshold "≥ 15 亿 (inclusive)"; 7星彩 inversion threshold not adopted; 七乐彩 60 days; official cutoff time instead of hard-coded draw time; province override with 1,040 base | spec §2, §7, §10 | A2, A12, A16, A23 | covered | Current requirement |
| S71: §8 "交付物" cards | complete | — | — | — | background | Describes the Report and Rules Config |
| S72: §8 disclaimer callout | complete | Disclaimer text | spec §10 | A19 | covered | Current requirement |
| S73: Footer | complete | Rules subject to the official sites | — | — | background | Delivered through S69 |
| S74: `lottery-rules.json` (entire file, necessary dependency) | complete | `meta`, `compliance`, 13 `games` entries, `engineHints` | spec §2–§8 | A1 | covered | Data source of the rules centre; values agree with the Report tables |

## Directory structure

Created (paths relative to the project root):

| Path | Responsibility |
| --- | --- |
| `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html` | Project scaffolding for the static web application |
| `lottery-rules.json` | Existing Rules Config at the repository root; used unchanged as the rule data source |
| `src/rules/` | Rule types, loader for `lottery-rules.json`, rule-version metadata and period-based version selection |
| `src/engine/` | Combinatorics and bet counting, selection expansion, number generation, tier matching, prize estimate and tax |
| `src/storage/` | Draw records in browser local storage; JSON / CSV import and validation |
| `src/stats/` | Omission, hot-cold, odd-even, sum and distribution statistics |
| `src/components/` | Application shell (navigation, footer, first-start dialog) and the feature pages |
| `src/**/*.test.ts` | Automated tests for the engine, storage, statistics and rules |

Modified: none. Deleted: none.

Not created: backend or server code, account / payment / order modules, native app packages, and the P2 modules (reminders, countdown, favourites / 守号, rules encyclopedia).

# Non-goals

- Selling or proxy-buying lottery tickets; orders, payment, recharge, withdrawal, redemption, settlement, account balances or any redeemable voucher.
- Predicting draws, "insider" numbers, expert recommendations, paid numbers, or wording suggesting future results can be predicted.
- Inducement wording such as high odds, guaranteed returns or rebates.
- Serving minors.
- 竞彩足球, 竞彩篮球, 传统足彩 (option combinations, no numbers), 即开型 games (刮刮乐, 顶呱刮) and local 福彩 games (Q3).
- 福彩3D plays beyond the core five as selectable plays (Q5).
- P2 modules: draw reminders, 60-day claim countdown, number favourites / 守号 / notes, rules encyclopedia (Q2).
- Automatic retrieval of draw results from official sites (Q4).
- Betting advice.

# Constraints

- Purely local static web application: no backend, account, payment SDK, order or money flow.
- Mandatory disclosures and labels; "模拟试算" on every prize amount and "历史统计，不代表未来" on every statistic.
- Rule data comes from `lottery-rules.json` as of 2026-11-29, with official sources and a "rules may change" notice.
- Rules are versioned by period; 福运奖, the DLT 8 亿 pool tier, province promotions and number limits are runtime parameters.
- 福运奖 threshold is "pool ≥ 15 亿 (inclusive)"; 8.26% is not hard-coded.
- 七乐彩 claim period is 60 calendar days.
- Feature names do not use 购彩 / 投注 / 下单 / 充值 / 提现.
- Comet configuration: Native workflow, artifact language `en`.

# Decisions

| ID | Decision | Choice |
| --- | --- | --- |
| Q1 | Product form | **A — local web application** (responsive, static files, runs in mobile and desktop browsers) |
| Q2 | Module priorities in this version | **B — P0 + P1** (rules centre, picker, complex/bank-drag and bet counting, compliance statement, draw results and history, simulated win check and prize estimate, statistics) |
| Q3 | Games in scope | **A — the 8 number-type games** (双色球, 超级大乐透, 七乐彩, 快乐8, 福彩3D, 排列3, 排列5, 7星彩) |
| Q4 | Draw result source | **A — manual entry + JSON / CSV file import**, with links to the official sites |
| Q5 | 福彩3D plays | **A — core five** (单选, 组选3, 组选6, 1D, 2D) selectable and simulated; the other eight shown in the prize table |
| D1 | Workflow | Single Native change; no Supervisor decomposition (the engine, picker and simulation share one data model) |
| D2 | Implementation stack (implementation choice) | Vite + React + TypeScript, Vitest for automated tests |

# Assumptions

These are Agent interpretations of source items the Report leaves open; they are part of the Shape presented for confirmation.

1. **Historical rule versions.** The Report requires that history is never recalculated with current rules (S2) but gives complete superseded data only for 双色球 (pre-2026014) and 大乐透 (pre-26014). The application ships those two superseded versions. Draws older than the oldest shipped version of a game (for example 快乐8 before the 2025-12-29 rules, 7星彩 before 2020-10-11) show "该期适用的规则版本未收录" instead of a simulated prize.
2. **排列5 组合复式.** The Report names the six forms but gives no bet-count or generation rule, so the picker offers 直选单式 and 直选定位复式 only.
3. **Multiplier where the Report is silent.** 福彩3D offers no multiplier. 七乐彩 uses 2–99 like the other games (the Report only says "支持多倍投注").
4. **Floating-prize range floor.** When the user does not enter tier parameters, the lower bound of a floating prize is twice the amount of the next lower tier, following the Report's "高奖级不低于次奖级 2 倍" rule.
5. **Weighted quick pick.** "加权" (S60) is implemented as marking preferred numbers with weight 3; unmarked numbers have weight 1.
6. **Browser storage.** Entered draw results and settings are stored only in the current browser; clearing browser data removes them.

# Open questions

None. Q1–Q5 are answered (see Decisions).

# Acceptance examples

The acceptance criteria are the 23 items submitted to Runtime as A1–A23; their sources are this brief and `specs/lottery-picker/spec.md`. The mapping from source items to acceptance IDs is in the Source coverage table above.
