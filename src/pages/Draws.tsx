import { useEffect, useState } from 'react';
import { gameById, type GameId } from '../rules/games';
import { drawShape, drawText, isValidDate, isValidPeriod, validateDrawNumbers, type DrawRecord } from '../engine/draw';
import { deleteDraw, listDraws, replaceDraw, upsertDraw } from '../storage/draws';
import { importDraws, type ImportReport } from '../storage/import';
import { fmt } from '../engine/format';
import { GameTabs, PageTitle } from '../components/Common';

interface DrawsProps {
  gameId: GameId;
  setGameId: (id: GameId) => void;
  onChanged: () => void;
}

interface Draft {
  id: string | null;
  period: string;
  date: string;
  /** Text per pool zone, e.g. "01 05 12". */
  zoneText: Record<string, string>;
  /** One digit per position. */
  digits: string[];
}

const emptyDraft = (gameId: GameId): Draft => ({ id: null, period: '', date: '', zoneText: {}, digits: gameById(gameId).positions.map(() => '') });

const parseNumbers = (text: string) =>
  text
    .split(/[^0-9]+/)
    .filter((s) => s.length > 0)
    .map(Number);

export function Draws({ gameId, setGameId, onChanged }: DrawsProps) {
  const game = gameById(gameId);
  const shape = drawShape(gameId);
  const draws = listDraws(gameId).reverse();
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(gameId));
  const [errors, setErrors] = useState<string[]>([]);
  const [importText, setImportText] = useState('');
  const [report, setReport] = useState<ImportReport | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(emptyDraft(gameId));
    setErrors([]);
    setReport(null);
    setImportError(null);
  }, [gameId]);

  const save = () => {
    const zones: Record<string, number[]> = {};
    const problems: string[] = [];
    if (!isValidPeriod(draft.period)) problems.push('期号应为 5–7 位数字');
    if (draft.date && !isValidDate(draft.date)) problems.push('开奖日期格式应为 YYYY-MM-DD');
    for (const z of shape.zones) {
      zones[z.key] = parseNumbers(draft.zoneText[z.key] ?? '').sort((a, b) => a - b);
    }
    const digits = shape.positions.length ? draft.digits.map((d) => (d === '' ? Number.NaN : Number(d))) : [];
    problems.push(...validateDrawNumbers(gameId, zones, digits));
    if (problems.length) return setErrors(problems);
    const rec = { gameId, period: draft.period, date: draft.date || undefined, zones, digits };
    if (draft.id) replaceDraw(draft.id, rec);
    else upsertDraw(rec);
    setDraft(emptyDraft(gameId));
    setErrors([]);
    onChanged();
  };

  const edit = (d: DrawRecord) => {
    const zoneText: Record<string, string> = {};
    for (const z of shape.zones) zoneText[z.key] = (d.zones[z.key] ?? []).join(' ');
    setDraft({ id: d.id, period: d.period, date: d.date ?? '', zoneText, digits: shape.positions.map((_, i) => String(d.digits[i] ?? '')) });
    setErrors([]);
  };

  const runImport = (format: 'json' | 'csv') => {
    setImportError(null);
    try {
      const r = importDraws(importText, format, listDraws());
      for (const rec of r.imported) upsertDraw(rec);
      setReport(r);
      if (r.imported.length) onChanged();
    } catch (e) {
      setReport(null);
      setImportError((e as Error).message);
    }
  };

  return (
    <>
      <PageTitle title="开奖记录">
        开奖结果由你手动录入或导入，保存在当前浏览器中，录入前请与官方网站核对。也可以在本机运行 <code>npm run fetch</code> 从官方接口抓取往届开奖到 <code>public/draws/</code>，应用启动时会自动加载（用户录入的记录优先，不会被覆盖）。
      </PageTitle>
      <GameTabs value={gameId} onChange={setGameId} />
      <div className="two-col">
        <section className="panel">
          <h2>{draft.id ? `修改第 ${draft.period} 期` : `录入${game.name}开奖结果`}</h2>
          <div className="form-grid">
            <label>
              期号
              <input value={draft.period} inputMode="numeric" placeholder="例如 2026100" onChange={(e) => setDraft({ ...draft, period: e.target.value.trim() })} />
            </label>
            <label>
              开奖日期（选填）
              <input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
            </label>
          </div>
          {shape.zones.map((z) => (
            <label key={z.key} className="stack">
              {z.label}（{z.count} 个，范围 {z.min}–{z.max}，用空格分隔）
              <input value={draft.zoneText[z.key] ?? ''} inputMode="numeric" placeholder={z.count > 1 ? Array.from({ length: Math.min(z.count, 4) }, (_, i) => String(z.min + i).padStart(2, '0')).join(' ') : '09'} onChange={(e) => setDraft({ ...draft, zoneText: { ...draft.zoneText, [z.key]: e.target.value } })} />
            </label>
          ))}
          {shape.positions.length > 0 && (
            <div className="stack">
              <span>各位数字</span>
              <div className="digit-row">
                {shape.positions.map((p, i) => (
                  <label key={p.label} className="digit-cell">
                    <span>{p.label}</span>
                    <input className="num" inputMode="numeric" maxLength={2} value={draft.digits[i]} placeholder={`${p.min}`} onChange={(e) => setDraft({ ...draft, digits: draft.digits.map((d, idx) => (idx === i ? e.target.value : d)) })} aria-label={p.label} />
                  </label>
                ))}
              </div>
            </div>
          )}
          {gameId === 'pl3' && <p className="hint">排列3 开奖号码为当期排列5 开奖号码的前三位。</p>}
          {errors.length > 0 && (
            <div className="notice error" role="alert">
              {errors.join('；')}
            </div>
          )}
          <div className="row">
            <button type="button" className="btn primary" onClick={save}>
              {draft.id ? '保存修改' : '保存开奖结果'}
            </button>
            {draft.id && (
              <button type="button" className="btn" onClick={() => setDraft(emptyDraft(gameId))}>
                取消修改
              </button>
            )}
          </div>
        </section>

        <section className="panel">
          <h2>批量导入</h2>
          <p className="muted">
            JSON：数组，或含 <code>draws</code> 数组的对象，每条含 <code>game</code>、<code>period</code>、<code>numbers</code>，可选 <code>date</code>。CSV：首列为 game、period、date（可选）、numbers。
          </p>
          <label className="stack">
            粘贴文件内容
            <textarea rows={6} value={importText} onChange={(e) => setImportText(e.target.value)} placeholder={'game,period,date,numbers\n双色球,2026100,2026-09-01,"01 02 03 04 05 06 | 09"'} />
          </label>
          <div className="row">
            <button type="button" className="btn" onClick={() => runImport('csv')} disabled={!importText.trim()}>
              按 CSV 导入
            </button>
            <button type="button" className="btn" onClick={() => runImport('json')} disabled={!importText.trim()}>
              按 JSON 导入
            </button>
          </div>
          {importError && (
            <div className="notice error" role="alert">
              {importError}
            </div>
          )}
          {report && (
            <div className="notice" role="status">
              <p>已导入 {report.imported.length} 条开奖记录。</p>
              {report.errors.length > 0 && (
                <>
                  <p>未导入 {report.errors.length} 条：</p>
                  <ul className="plain-list">
                    {report.errors.map((e) => (
                      <li key={e.line}>
                        第 {e.line} {importText.trim().startsWith('[') || importText.trim().startsWith('{') ? '条' : '行'}：{e.message}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
        </section>
      </div>

      <section className="panel">
        <h2>已记录的开奖结果</h2>
        {draws.length === 0 ? (
          <p className="muted">还没有{game.name}的开奖记录。在上方录入或导入后，可用于模拟对奖和统计。</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>期号</th>
                <th>开奖日期</th>
                <th>开奖号码</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {draws.map((d) => (
                <tr key={d.id}>
                  <td>{d.period}</td>
                  <td>{d.date ?? '—'}</td>
                  <td className="numbers">{drawText(d)}</td>
                  <td>
                    <button type="button" className="link-btn" onClick={() => edit(d)}>
                      修改
                    </button>{' '}
                    <button
                      type="button"
                      className="link-btn danger"
                      onClick={() => {
                        deleteDraw(d.id);
                        if (draft.id === d.id) setDraft(emptyDraft(gameId));
                        onChanged();
                      }}
                    >
                      删除
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="muted small">共 {fmt(draws.length)} 期。数据仅保存在当前浏览器，清除浏览器数据后会丢失。</p>
      </section>
    </>
  );
}
