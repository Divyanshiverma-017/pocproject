export default function StatusBar({
  status,
  faceCount,
  gazeState,
  lookAwaySeconds,
  lookAwayThreshold,
  gazeDebug,
}) {
  const statusLabel = {
    idle: 'Idle',
    loading: 'Loading models…',
    ready: 'Ready',
    monitoring: 'Monitoring',
    error: 'Error',
  }[status] ?? status;

  const gazeLabel =
    gazeState === 'focused'
      ? 'On screen'
      : gazeState === 'away'
        ? `Away (${lookAwaySeconds.toFixed(1)}s / ${lookAwayThreshold}s)`
        : '—';

  return (
    <section className="status-bar">
      <div className="status-item">
        <span className="status-label">System</span>
        <span className={`status-value status-${status}`}>{statusLabel}</span>
      </div>
      <div className="status-item">
        <span className="status-label">Faces</span>
        <span className={`status-value ${faceCount > 1 ? 'status-warn' : ''}`}>
          {faceCount}
        </span>
      </div>
      <div className="status-item">
        <span className="status-label">Gaze</span>
        <span className={`status-value gaze-${gazeState}`}>{gazeLabel}</span>
      </div>
      {gazeDebug.avgH != null && (
        <div className="status-item status-debug">
          <span className="status-label">Debug</span>
          <span className="status-value mono">
            H:{gazeDebug.avgH} V:{gazeDebug.avgV} Yaw:{gazeDebug.headYaw}
          </span>
        </div>
      )}
    </section>
  );
}
