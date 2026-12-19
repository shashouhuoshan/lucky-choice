import { DISCLAIMER, STATEMENTS } from '../compliance/text';

/** The compliance dialog shown on first start and from the "合规声明" entry. */
export function ComplianceDialog({ onAcknowledge }: { onAcknowledge: () => void }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="compliance-title">
      <div className="modal">
        <h2 id="compliance-title">使用前请阅读</h2>
        <ol className="statements">
          {STATEMENTS.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <div className="disclaimer">
          {DISCLAIMER.map((s) => (
            <p key={s}>{s}</p>
          ))}
        </div>
        <button type="button" className="btn primary" onClick={onAcknowledge}>
          我已阅读并知悉
        </button>
      </div>
    </div>
  );
}

/** The persistent statement strip at the bottom of every page. */
export function StatementFooter() {
  return (
    <footer className="footer">
      <ul className="footer-list">
        {STATEMENTS.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <p className="footer-links">
        官方渠道：
        <a href="https://www.cwl.gov.cn" target="_blank" rel="noreferrer noopener">
          中国福彩网
        </a>
        <a href="https://www.lottery.gov.cn" target="_blank" rel="noreferrer noopener">
          中国体彩网
        </a>
      </p>
    </footer>
  );
}
