const ALERT_META = {
  multiple_faces: { label: 'Multiple Faces', icon: '👥', className: 'alert-multiple' },
  gaze: { label: 'Gaze Away', icon: '👁️', className: 'alert-gaze' },
};

export default function AlertPanel({ alerts, onClear }) {
  return (
    <section className="panel alerts-panel">
      <header className="panel-header">
        <h2>Alerts</h2>
        {alerts.length > 0 && (
          <button type="button" className="btn-text" onClick={onClear}>
            Clear
          </button>
        )}
      </header>

      {alerts.length === 0 ? (
        <p className="empty-state">No violations detected yet.</p>
      ) : (
        <ul className="alert-list">
          {alerts.map((alert) => {
            const meta = ALERT_META[alert.type] ?? {
              label: 'Alert',
              icon: '⚠️',
              className: 'alert-generic',
            };
            return (
              <li key={alert.id} className={`alert-item ${meta.className}`}>
                <span className="alert-icon" aria-hidden="true">
                  {meta.icon}
                </span>
                <div className="alert-body">
                  <strong>{meta.label}</strong>
                  <p>{alert.message}</p>
                  <time>{alert.timestamp}</time>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
