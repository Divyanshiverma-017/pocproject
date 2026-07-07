export default function ProctoringView({ videoRef, canvasRef, isActive, faceCount }) {
  return (
    <div className="video-wrapper">
      <video ref={videoRef} className="video-feed" playsInline muted />
      <canvas ref={canvasRef} className="video-overlay" />
      {!isActive && (
        <div className="video-placeholder">
          <span>Camera preview will appear here</span>
        </div>
      )}
      {faceCount > 1 && (
        <div className="live-banner live-banner-danger" role="alert">
          Multiple faces detected
        </div>
      )}
    </div>
  );
}
