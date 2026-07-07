import { useProctoring } from './hooks/useProctoring';
import ProctoringView from './components/ProctoringView';
import StatusBar from './components/StatusBar';
import AlertPanel from './components/AlertPanel';
import './App.css';

export default function App() {
  const {
    videoRef,
    canvasRef,
    status,
    error,
    faceCount,
    gazeState,
    lookAwaySeconds,
    gazeDebug,
    alerts,
    isActive,
    start,
    stop,
    clearAlerts,
    lookAwayThreshold,
  } = useProctoring();

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <p className="eyebrow">Edge Proctoring POC</p>
          <h1>Real-Time Browser Proctoring</h1>
          <p className="subtitle">
            All AI runs locally in your browser via Google MediaPipe — no video leaves your device.
          </p>
        </div>
        <div className="header-actions">
          {!isActive ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={start}
              disabled={status === 'loading'}
            >
              {status === 'loading' ? 'Loading models…' : 'Start Proctoring'}
            </button>
          ) : (
            <button type="button" className="btn btn-danger" onClick={stop}>
              Stop
            </button>
          )}
        </div>
      </header>

      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}

      <main className="app-main">
        <div className="main-column">
          <ProctoringView
            videoRef={videoRef}
            canvasRef={canvasRef}
            isActive={isActive}
            faceCount={faceCount}
          />
          <StatusBar
            status={status}
            faceCount={faceCount}
            gazeState={gazeState}
            lookAwaySeconds={lookAwaySeconds}
            lookAwayThreshold={lookAwayThreshold}
            gazeDebug={gazeDebug}
          />
        </div>

        <aside className="side-column">
          <section className="panel rules-panel">
            <h2>Detection Rules</h2>
            <ul className="rules-list">
              <li>
                <strong>Multiple faces</strong> — Alert when more than one face appears in frame.
              </li>
              <li>
                <strong>Gaze tracking</strong> — Alert after {lookAwayThreshold}s of continuous
                look-away (iris + head pose).
              </li>
              <li>
                <strong>Privacy</strong> — Processing happens on-device; no server upload.
              </li>
            </ul>
          </section>
          <AlertPanel alerts={alerts} onClear={clearAlerts} />
        </aside>
      </main>
    </div>
  );
}
