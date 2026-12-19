import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { DISCLAIMER, SIMULATED_LABEL, STATS_LABEL, STATEMENTS, TAX_TEXT } from '../compliance/text';
import { RULE_CHANGE_LOG } from '../rules/versions';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');

function walk(dir: string): string[] {
  return readdirSync(dir)
    .map((name) => join(dir, name))
    .flatMap((p) => (statSync(p).isDirectory() ? walk(p) : [p]))
    .filter((p) => /\.tsx$/.test(p));
}

/** User-facing interface sources: everything except the module that holds the disclosure texts. */
const uiFiles = [join(ROOT, 'App.tsx'), join(ROOT, 'main.tsx'), ...walk(join(ROOT, 'components')), ...walk(join(ROOT, 'pages'))];

describe('interface wording (A19)', () => {
  const RESERVED = ['购彩', '投注', '下单', '充值', '提现'];

  it('never uses the reserved transaction words in feature names or interface text', () => {
    for (const file of uiFiles) {
      const text = readFileSync(file, 'utf8');
      for (const word of RESERVED) expect(text, `${file} contains ${word}`).not.toContain(word);
    }
  });

  it('keeps the reserved words only inside the mandatory disclosures', () => {
    const disclosures = [...STATEMENTS, ...DISCLAIMER, TAX_TEXT].join('');
    for (const word of ['购彩', '投注', '充值']) expect(disclosures).toContain(word);
  });

  it('mentions prediction only to deny it', () => {
    for (const file of [...uiFiles, join(ROOT, 'compliance', 'text.ts')]) {
      const lines = readFileSync(file, 'utf8').split('\n').filter((l) => l.includes('预测'));
      for (const line of lines) expect(line, `${file}: ${line.trim()}`).toMatch(/不能|不可|不存在|警惕|可预测中奖的方法/);
    }
  });

  it('labels simulated prizes and historical statistics', () => {
    expect(SIMULATED_LABEL).toBe('模拟试算');
    expect(STATS_LABEL).toBe('历史统计，不代表未来');
    expect(readFileSync(join(ROOT, 'pages', 'Simulate.tsx'), 'utf8')).toContain(SIMULATED_LABEL);
    expect(readFileSync(join(ROOT, 'pages', 'Statistics.tsx'), 'utf8')).toContain('历史统计');
  });

  it('lists the five rule-change events with their period numbers (A1)', () => {
    expect(RULE_CHANGE_LOG.map((e) => e.date)).toEqual(['2024-09-01', '2025-12', '2026-01-16', '2026-02-01 / 02-02', '2026-07-05']);
    const text = RULE_CHANGE_LOG.map((e) => e.title + e.text).join('');
    for (const needle of ['2026014', '26014', '2026076']) expect(text).toContain(needle);
  });
});
