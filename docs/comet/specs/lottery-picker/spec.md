# Capability: lottery-picker

Complete target specification of the lottery number-picking web application after this change.

## 1. Product form and positioning

- A responsive **local web application** built to static files. It runs in a mobile or desktop browser without a backend, account system or network dependency. All user data stays in the browser's local storage.
- Positioning: random number generation + combinatorics + information display. It does not sell lottery tickets, does not predict draws and does not handle money (see §10).
- The UI language is Simplified Chinese.

## 2. Games and rule data

**Rule data source.** The application reads `lottery-rules.json` (data as of 2026-11-29) as the rule configuration. A separate version metadata file supplements it with effective periods and superseded rule versions (§3).

**Games in scope** (8 number-type games, grouped by issuer):

| id | Name | Issuer | Number structure | Price | Draw days | Multiplier | Single-ticket limit |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ssq | 双色球 | 福彩 | 红球 1–33 选 6 + 蓝球 1–16 选 1 | 2 CNY | 周二 / 周四 / 周日 | 2–99 | 20,000 CNY |
| dlt | 超级大乐透 | 体彩 | 前区 1–35 选 5 + 后区 1–12 选 2; 追加 +1 CNY per bet | 2 CNY | 周一 / 周三 / 周六 | 2–99 | 20,000 CNY basic; 30,000 CNY with 追加 |
| qlc | 七乐彩 | 福彩 | 基本号 1–30 选 7; draw adds 1 special number | 2 CNY | 周一 / 周三 / 周五 | 2–99 | 20,000 CNY |
| kl8 | 快乐8 | 福彩 | 1–80 选 1–10; 20 numbers drawn per period | 2 CNY | daily | 2–15 | 10,000 bets |
| fc3d | 福彩3D | 福彩 | 3 positional digits 0–9 | 2 CNY | daily | — | — |
| pl3 | 排列3 | 体彩 | 3 positional digits 0–9 | 2 CNY | daily | 2–99 | 20,000 CNY |
| pl5 | 排列5 | 体彩 | 5 positional digits 0–9 | 2 CNY | daily | 2–99 | 20,000 CNY |
| qxc | 7星彩 | 体彩 | 6 positional digits 0–9 + special position 0–14 | 2 CNY | 周二 / 周五 / 周日 | 2–99 | 20,000 CNY |

**Game information page.** Each game shows: issuer, number structure, price per bet, draw days, sales cutoff where the Report gives one (双色球 20:00, 排列3/排列5 21:00; otherwise the approximate draw time with a note to follow the official announcement), multiplier range, single-ticket limit, bet/selection modes, the full prize-tier table (fixed and floating tiers distinguished, conditional tiers marked), total combinations, first-prize condition and odds, and overall win rate.

- Overall win rates are computed from combinations, not copied from media: 双色球 shows 6.71% with 福运奖 off and 11.66% with it on; the figure 8.26% is not used.
- 快乐8 shows the full 10-mode prize table exactly as in the Report and its win-rate row.
- 大乐透 shows both fixed-prize columns (pool below / at or above 8 亿).

**Out of scope but explained**: 竞彩足球, 竞彩篮球, 传统足彩, 刮刮乐, 顶呱刮 and local 福彩 games are listed on the games overview with a one-line reason (no number-selection step) and a link to the official site.

## 3. Rule versioning

- Every game has one or more rule versions; each version has an effective period boundary (`effectiveFrom` period).
- The active version is chosen by the **period number of the draw being simulated**, never by the current date alone.
- Shipped versions:
  - 双色球: `2026-01-29` (from period 2026014) and the superseded pre-2026 version (no 福运奖; same six tiers and fixed amounts; single-bet floating caps only, no period total caps).
  - 超级大乐透: `2026-02` (from period 26014, 7 tiers) and the superseded 9-tier version (三等奖 4+2 = 10,000; 四等奖 5+0 = 3,000; 五等奖 4+1 = 300; 六等奖 3+2 = 200; 七等奖 4+0 = 100; 八等奖 3+1 / 2+2 = 15; 九等奖 3+0 / 2+1 / 1+2 / 0+2 = 5; no pool tiers, no period caps).
  - 快乐8: `2025-12-29` only. 7星彩: `2020-10-11` only. 七乐彩: current (2021-11 text with the 2024-09-01 correction). 福彩3D, 排列3, 排列5: current.
- A draw whose period predates every shipped version of its game is **not** simulated with the current rules. The application shows "该期适用的规则版本未收录" and offers no prize result for it.
- The rules centre displays a rule-change log with the five Report events: 2024-09-01 tax rule; 2025-12 快乐8 revision; 2026-01-16 announcements; 2026-02-01 / 02-02 new rules for 双色球 (period 2026014) and 大乐透 (period 26014); 2026-07-05 福运奖 paused from period 2026076.
- The rules centre states the data date (2026-11-29), the official sources (中国福彩网, 中国体彩网, 财政部 announcements) and a notice that rules may change and official announcements prevail.
- Pre-2025-08 快乐8 values (选九中九 30 万 fixed, 选一中一 4.6, 选七中七 1 万, 选四中四 100, 选六中六 3000) are never shown as current.

## 4. Number picker

Available for all 8 games.

**Selection modes**

| Game | Modes |
| --- | --- |
| 双色球 | 单式; 红球复式 (≥ 7 red); 蓝球复式 (≥ 2 blue); 全复式; 单式胆拖 (1–5 red 胆码); 复式胆拖 |
| 超级大乐透 | 单式; 前区复式; 后区复式; 双区复式; 前区胆拖; 后区胆拖; 双区胆拖; 追加 |
| 七乐彩 | 单式; 复式 (8–16 numbers); 胆拖 (1–6 胆码) |
| 快乐8 | 选一 … 选十; 单式; 复式 (all modes); 胆拖 (选二 … 选十) |
| 福彩3D | 单选; 组选3 (one pair + one different digit); 组选6 (three distinct digits); 1D (one position); 2D (two positions) |
| 排列3 | 直选; 组选3; 组选6 |
| 排列5 | 直选单式; 直选定位复式 (several digits per position) |
| 7星彩 | 单式; 定位复式 — per-position digit sets for the six digits and the special position (this covers 前六位复式, 最后一位复式 and 全复式) |

福彩3D plays outside the core five (猜1D, 猜2D, 通选, 和数, 包选, 猜大小, 猜三同, 拖拉机, 猜奇偶) appear only in the prize table on the game information page.

**Quick pick.** Generates valid numbers uniformly at random: correct count per zone or position, within range, no duplicates inside a zone that forbids them.

**Weighted quick pick.** The user can mark numbers of a pool zone as "偏好". Marked numbers have a higher inclusion probability (weight 3) than unmarked numbers (weight 1); with no marks the result is uniform. The control carries the text "加权只改变生成概率，不影响中奖概率".

**Manual selection.** The user selects numbers directly. Invalid input is rejected with a message: number out of range, duplicate in a zone, too few or too many numbers, 胆码 count outside the allowed range, fewer numbers than required.

**Filtered generation.** Available conditions:

| Filter | Meaning |
| --- | --- |
| 排除号码 | None of the marked numbers appears |
| 奇偶比 | Count of odd numbers within a min–max range |
| 大小比 | Count of "big" numbers (number > midpoint of the zone range) within a min–max range |
| 和值区间 | Sum of the numbers within a min–max range |
| 最长连号 | Length of the longest run of consecutive numbers is at most N |
| 与上期重号 | Count of numbers that also appeared in the most recent recorded draw of the game is at most N |

- Ratio, sum and consecutive filters target one zone that the user selects; the default is the first zone with at least 2 numbers to pick (红球 / 前区 / 基本号 / the 快乐8 pool). 排除号码 applies per zone.
- The repeat filter is unavailable, with an explanatory message, when no draw is recorded for the game.
- Generation draws candidates at random and keeps those that satisfy all filters. After 10,000 unsuccessful candidates the application stops and shows "条件过严，未找到符合条件的号码，请放宽条件"; it never returns a number that violates a filter.

**Export.** The generated numbers can be copied to the clipboard and downloaded as a plain-text `.txt` file.

## 5. Bet counting and amount

- Complex (复式) bet count = product over zones of C(numbers selected in the zone, numbers to pick from the zone).
- Bank-drag (胆拖) bet count = product over zones of C(拖码 count, pick − 胆码 count).
- Positional complex bet count = product over positions of the number of digits selected for that position.
- Amount = bets × price per bet × multiplier; for 大乐透 with 追加 the amount is multiplied by 1.5.
- Examples that must hold:
  - 双色球 8 red + 3 blue → 84 bets, 168 CNY
  - 大乐透 6 front + 3 back → 18 bets, 36 CNY
  - 快乐8 选五 with 8 numbers → 56 bets, 112 CNY
  - 双色球 3 胆码 + 5 拖码 → 10 bets
  - 7星彩 two digits on each of the six positions and one special digit → 64 bets
- Bets, amount, multiplier and 追加 are shown in real time while the selection changes.
- The multiplier input is limited to the game's range (§2).
- When a selection exceeds the single-ticket limit, the application shows a warning naming the limit: 20,000 CNY (30,000 CNY for 大乐透 with 追加), or 10,000 bets for 快乐8. The warning does not delete the selection.

## 6. Simulated win check ("模拟对奖")

Every prize figure in this section is labelled **模拟试算**.

**Input**: a selection (single, complex, bank-drag or positional), a multiplier, optional 追加, and a draw result stored for the game (§8).

**Rule for all games**: a complex, bank-drag or positional selection is first expanded into single bets; each single bet is awarded only its highest matching tier (no stacking); the prizes of all single bets are summed and multiplied by the multiplier.

**双色球** (per single bet; red hits / blue hit): 6+1 一等奖 (floating); 6+0 二等奖 (floating); 5+1 三等奖 3,000; 5+0 or 4+1 四等奖 200; 4+0 or 3+1 五等奖 10; 0/1/2+1 六等奖 5; 3+0 福运奖 5 — only when the 福运奖 switch is on.

**超级大乐透** (front hits / back hits): 5+2 一等奖 (floating); 5+1 二等奖 (floating); 5+0 or 4+2 三等奖; 4+1 四等奖; 4+0 or 3+2 五等奖; 3+1 or 2+2 六等奖; 3+0 / 2+1 / 1+2 / 0+2 七等奖. Fixed amounts depend on the pool tier (§7).

**七乐彩** (basic hits / special-number hit): 7+0 一等奖 (floating); 6+1 二等奖 (floating); 6+0 三等奖 (floating); 5+1 四等奖 200; 5+0 五等奖 50; 4+1 六等奖 10; 4+0 七等奖 5.

**快乐8**: the play mode (选一 … 选十) and the number of matches select the prize from the mode's table. 选七, 选八, 选九 and 选十 pay 2 CNY when 0 numbers match. 选十中十 and 选九中九 are floating tiers (caps 5,000,000 and 250,000).

**福彩3D core plays**: 单选 — all three digits match in position; 组选3 — the draw number is a pair and the selected digits equal the draw digits regardless of order; 组选6 — the draw number has three distinct digits and the selected digits equal them regardless of order; 1D — the selected position's digit matches; 2D — both selected positions match.

**排列3**: 直选, 组选3, 组选6 as for 福彩3D. **排列5**: 一等奖 when all five digits match in position (100,000 CNY).

**7星彩** (positional hits among the six digits / special-position hit; positions need not be consecutive): 6+1 一等奖 (floating); 6+0 二等奖 (floating); 5+1 三等奖 3,000; 5+0 or 4+1 四等奖 500; 4+0 or 3+1 五等奖 30; 3+0 / 2+1 / 1+1 / 0+1 六等奖 5.

## 7. Runtime parameters and prize amounts

Runtime parameters are entered by the user for the simulated period and are stored with the selection; they are never hard-coded.

| Parameter | Games | Effect |
| --- | --- | --- |
| 福运奖 switch (default off, as of 2026-11-29) | 双色球 | On: 3+0 wins 5 CNY. Off: 3+0 wins nothing |
| Pool ≥ 8 亿 switch | 超级大乐透 | On: tiers 3–7 pay 6,666 / 380 / 200 / 18 / 7. Off: 5,000 / 300 / 150 / 15 / 5 |
| Province promotion override for 单选 / 组选3 / 组选6 (base 1,040 / 346 / 173) | 福彩3D | Replaces the three fixed amounts; shown as an override |
| Per floating tier: tier prize pool and number of winning bets | all games with floating tiers | Enables the calculation below |

**Fixed tiers** pay the configured amount for the active rule version, pool tier and overrides.

**Floating tiers** (一等奖 / 二等奖 of 双色球, 大乐透, 七乐彩, 7星彩; 快乐8 选十中十 and 选九中九):

- Without tier parameters the result is a **range**: from the guarantee floor to the per-bet cap, shown as "预计区间" and never as a single expected amount. The guarantee floor is twice the amount of the next lower tier (for 快乐8: 选九中九 ≥ 2 × 2,000 = 4,000; 选十中十 ≥ 2 × 8,000 = 16,000).
- With tier parameters: per-bet prize = min(tier pool ÷ winning bets, per-bet cap); if per-bet prize × winning bets exceeds the period total cap, per-bet prize = period cap ÷ winning bets; finally the guarantee floor applies unless it would exceed the cap.
- Per-bet caps: 双色球 一等奖 10,000,000 (period cap 100,000,000), 二等奖 5,000,000 (period cap 70,000,000); 大乐透 一等奖 10,000,000 (period cap 100,000,000), 二等奖 5,000,000 (period cap 100,000,000); 七乐彩 一等奖 5,000,000; 7星彩 一等奖 5,000,000; 快乐8 选十中十 5,000,000, 选九中九 250,000.
- 大乐透 追加: only floating tiers are increased; the 追加 part is 80% of the basic per-bet prize (total 1.8×). Fixed tiers are unchanged.
- The 福运奖 start condition is displayed as "奖池 ≥ 15 亿元（含）自动启动；某期开奖后奖池低于 3 亿元时停止".

## 8. Draw results

- Draw results are **entered by the user**: manually in a form, or by importing a JSON or CSV file.
- A draw record holds: game, period number, draw date (optional) and the drawn numbers.
- Manual entry validates count, range and uniqueness (7 基本号 + 1 特别号 for 七乐彩; 20 numbers for 快乐8; 6 + 1 for 双色球; 5 + 2 for 大乐透; 7 positions for 7星彩; 3 digits for 福彩3D / 排列3; 5 digits for 排列5). Invalid input is rejected with a message.
- Import validates every row, reports each invalid row with its reason and line number, and imports only valid rows. Duplicate period numbers for the same game are rejected.
- The 排列3 entry form shows the hint "排列3 开奖号码为当期排列5 开奖号码的前三位".
- Records are stored in the browser and persist after reload. The user can list, edit and delete them.
- Each record links to the official site (cwl.gov.cn for 福彩, lottery.gov.cn for 体彩) so the user can verify the numbers.

## 9. Statistics

Computed from the stored draws of a game:

- 遗漏: periods since each number last appeared (current omission) and its maximum omission.
- 冷热: appearance counts of each number over the most recent N periods (default 30, adjustable).
- 奇偶: distribution of odd/even counts per draw.
- 和值: distribution of sums per draw.
- 分布: appearance frequency of each number in the zone.

Charts and tables carry the label "历史统计，不代表未来". With no stored draws the page shows an empty state asking the user to enter draw results. No page or control suggests that statistics can predict a draw.

## 10. Compliance layer

- **First start**: a dialog must be acknowledged before the main functions are used. The acknowledgement is remembered; a "合规声明" entry reopens the dialog.
- **Persistent footer** on every page with the five mandatory statements:
  1. 本应用不销售彩票，不提供投注、充值、兑奖服务；购彩请到线下实体店。
  2. 开奖为独立随机事件，历史数据不能预测未来结果。
  3. 未满 18 周岁不得购买彩票及兑奖。
  4. 返奖率约 50%–73%，数学期望为负，理性购彩、量力而行。
  5. 倍数只改变中奖后的金额，不改变中奖概率。
- **Disclaimer** (in the dialog and the compliance page): the application is a number-generation, combinatorics and information tool; it is not betting advice or legal advice; rules may change and official announcements prevail; beware of "prediction software", "insider numbers" and "online lottery sales" scams.
- **Labels**: every simulated prize amount is labelled 模拟试算; every statistic is labelled 历史统计，不代表未来.
- **Absent by design**: no payment SDK, account, balance, order, recharge, withdrawal, redemption, settlement or redeemable voucher; no "预测", "专家推荐", "内幕" or paid-number feature; no inducement wording.
- **Feature naming**: navigation items, page titles, button labels and section headings do not use the words 购彩, 投注, 下单, 充值 or 提现. These words occur only inside the mandatory disclosure and legal texts.
- **Tax and claim rule** (shown with every simulation result): total prizes of one application (same person, same period, same game) up to 10,000 CNY are tax-free; above 10,000 CNY the full amount is taxed at 20%; prizes above 3,000 CNY require real-name registration; the claim period is 60 calendar days from the draw date.
- **Sources**: the rules centre names the official sources and the data date 2026-11-29.
