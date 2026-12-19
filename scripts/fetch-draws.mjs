#!/usr/bin/env node
// Fetches recent draw results from the official public APIs and writes one JSON
// file per game into public/draws/, which the application loads on startup.
// Usage: npm run fetch [-- [--game ssq] [--count 30]]
// The application stays purely local: this script is the only network step.
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'draws');

/** 福彩 games on cwl.gov.cn, keyed by the app's game id; the API takes the site's game code as name. */
export const CWL_GAMES = { ssq: 'ssq', kl8: 'kl8', fc3d: '3d', qlc: 'qlc' };
/** 体彩 games on webapi.sporttery.cn, keyed by the app's game id; 排列5 and 7星彩 use the site's six-digit/two-digit codes. */
export const TC_GAMES = { dlt: 85, pl3: 35, pl5: '350133', qxc: '04' };

/** Expected numbers per zone / position for a basic sanity check (the app re-validates on merge). */
const SHAPES = {
  ssq: { zones: { red: [6, 1, 33], blue: [1, 1, 16] }, digits: 0 },
  dlt: { zones: { front: [5, 5, 35], back: [2, 2, 12] }, digits: 0 },
  qlc: { zones: { main: [7, 7, 30], special: [1, 1, 30] }, digits: 0 },
  kl8: { zones: { main: [20, 20, 80] }, digits: 0 },
  fc3d: { zones: {}, digits: 3 },
  pl3: { zones: {}, digits: 3 },
  pl5: { zones: {}, digits: 5 },
  qxc: { zones: {}, digits: 7 },
};

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : Number.NaN;
};

function buildRecord(gameId, period, date, values) {
  const shape = SHAPES[gameId];
  const problems = [];
  if (!/^\d{5,7}$/.test(period)) return { problem: `期号不合法：${period}` };
  if (shape.digits > 0) {
    const digits = values.map(num);
    if (digits.length !== shape.digits) return { problem: `${gameId} 第 ${period} 期号码个数不符（${digits.length}/${shape.digits}）` };
    if (digits.some((n) => Number.isNaN(n))) return { problem: `${gameId} 第 ${period} 期存在非数字` };
    const maxes = gameId === 'qxc' ? [9, 9, 9, 9, 9, 9, 14] : Array(shape.digits).fill(9);
    if (digits.some((n, i) => n < 0 || n > maxes[i])) return { problem: `${gameId} 第 ${period} 期号码超出范围` };
    return { record: { id: `${gameId}:${period}`, gameId, period, date, zones: {}, digits } };
  }
  const zones = {};
  for (const [key, [count, , max]] of Object.entries(shape.zones)) {
    const nums = (values[key] ?? []).map(num);
    if (nums.length !== count) return { problem: `${gameId} 第 ${period} 期 ${key} 号码个数不符（${nums.length}/${count}）` };
    if (nums.some((n) => Number.isNaN(n) || n < 1 || n > max)) return { problem: `${gameId} 第 ${period} 期 ${key} 号码超出范围` };
    zones[key] = [...new Set(nums)].sort((a, b) => a - b);
    if (zones[key].length !== count) return { problem: `${gameId} 第 ${period} 期 ${key} 存在重复号码` };
  }
  return { record: { id: `${gameId}:${period}`, gameId, period, date, zones, digits: [] } };
}

/** Parses a findDrawNotice response into app records; invalid entries become problems. */
export function parseCwl(gameId, payload) {
  const list = payload?.result ?? [];
  const records = [];
  const problems = [];
  for (const item of list) {
    const period = String(item?.code ?? '').trim();
    const date = String(item?.date ?? '').trim().slice(0, 10) || undefined;
    const red = String(item?.red ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const blue = String(item?.blue ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const values =
      gameId === 'ssq'
        ? { red, blue }
        : gameId === 'qlc'
          ? { main: red, special: blue }
          : gameId === 'kl8'
          ? { main: red }
          : red; // fc3d takes the digits path with the flat list
    const r = buildRecord(gameId, period, date, values);
    if (r.problem) problems.push(r.problem);
    else records.push(r.record);
  }
  return { records, problems };
}

/** Parses a getHistoryPageListV1 response into app records. */
export function parseSporttery(gameId, payload) {
  const list = payload?.value?.list ?? [];
  const records = [];
  const problems = [];
  for (const item of list) {
    const period = String(item?.lotteryDrawNum ?? '').trim();
    const date = String(item?.lotteryDrawTime ?? '').trim() || undefined;
    const values = String(item?.lotteryDrawResult ?? '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    // Zone games take one flat list; split it by the shape's zone order.
    let input = values;
    if (SHAPES[gameId].digits === 0) {
      input = {};
      let i = 0;
      for (const [key, [count]] of Object.entries(SHAPES[gameId].zones)) {
        input[key] = values.slice(i, i + count);
        i += count;
      }
    }
    const r = buildRecord(gameId, period, date, input);
    if (r.problem) problems.push(r.problem);
    else records.push(r.record);
  }
  return { records, problems };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchCwl(gameId, name, count) {
  const referer = 'https://www.cwl.gov.cn/ygkj/wqkjgg/ssq/';
  // Warm-up: collect any cookies the site sets, then call the JSON API with them.
  const warm = await fetch(referer, { headers: { 'User-Agent': UA } });
  const cookies = (warm.headers.getSetCookie?.() ?? []).map((c) => c.split(';')[0]).join('; ');
  const url = `https://www.cwl.gov.cn/cwl_admin/front/cwlkj/search/kjxx/findDrawNotice?name=${encodeURIComponent(name)}&issueCount=&issueStart=&issueEnd=&dayStart=&dayEnd=&pageNo=1&pageSize=${Math.min(count, 100)}&week=&systemType=PC`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': UA,
      Referer: referer,
      Accept: 'application/json, text/javascript, */*; q=0.01',
      'X-Requested-With': 'XMLHttpRequest',
      ...(cookies ? { Cookie: cookies } : {}),
    },
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`接口返回 HTTP ${res.status}`);
  const payload = await res.json();
  return parseCwl(gameId, payload);
}

async function fetchSporttery(gameId, gameNo, count) {
  const url = `https://webapi.sporttery.cn/gateway/lottery/getHistoryPageListV1.qry?gameNo=${gameNo}&provinceId=0&pageSize=${count}&isVerify=1&pageNo=1`;
  const res = await fetch(url, { headers: { 'User-Agent': UA, Referer: 'https://game.sporttery.cn/' } });
  if (!res.ok) throw new Error(`接口返回 HTTP ${res.status}`);
  const payload = await res.json();
  if (!payload?.success) throw new Error(`接口返回错误：${payload?.errorMessage ?? '未知'}`);
  return parseSporttery(gameId, payload);
}

export async function fetchGame(gameId, count) {
  if (gameId in CWL_GAMES) return fetchCwl(gameId, CWL_GAMES[gameId], count);
  return fetchSporttery(gameId, TC_GAMES[gameId], count);
}

async function main() {
  const args = process.argv.slice(2);
  const getArg = (flag) => {
    const i = args.indexOf(flag);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const count = Math.max(1, Math.min(365, Number(getArg('--count')) || 30));
  const only = getArg('--game');
  const gameIds = only ? [only] : [...Object.keys(CWL_GAMES), ...Object.keys(TC_GAMES)];
  if (only && !(only in CWL_GAMES || only in TC_GAMES)) {
    console.error(`未知彩种：${only}。可选：${Object.keys(CWL_GAMES).join(', ')}, ${Object.keys(TC_GAMES).join(', ')}`);
    process.exit(1);
  }
  await mkdir(OUT_DIR, { recursive: true });
  let fetchedTotal = 0;
  const failed = [];
  for (const gameId of gameIds) {
    try {
      const { records, problems } = await fetchGame(gameId, count);
      if (records.length === 0) {
        failed.push(gameId);
        console.log(`✕ ${gameId}: 接口未返回开奖数据${problems.length ? `（${problems[0]}…）` : ''}。该彩种暂无可用接口或被拦截，跳过。`);
      } else {
        const file = join(OUT_DIR, `${gameId}.json`);
        await writeFile(file, `${JSON.stringify(records, null, 1)}\n`, 'utf8');
        fetchedTotal += records.length;
        console.log(`✓ ${gameId}: 写入 ${records.length} 期（${records[0].period} – ${records.at(-1).period}）→ public/draws/${gameId}.json`);
        for (const p of problems) console.log(`  跳过：${p}`);
      }
    } catch (e) {
      failed.push(gameId);
      console.log(`✕ ${gameId}: ${e.message}。可能是网络环境拦截了官方接口，请稍后重试；不影响手动录入。`);
    }
    await sleep(500);
  }
  console.log(`完成：共抓取 ${fetchedTotal} 期${failed.length ? `；未成功：${failed.join(', ')}` : ''}。重新运行 npm run build 后应用启动时会自动加载。`);
  if (fetchedTotal === 0) process.exit(1);
}

const invokedDirectly = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (invokedDirectly) main().catch((e) => { console.error(e); process.exit(1); });
