# Real-Time Edge Proctoring POC

Browser-based proctoring proof-of-concept using **React** and **Google MediaPipe**. All AI inference runs locally in the client — no video is sent to a server.

## Features

| Feature | Description |
|---------|-------------|
| **Multiple face detection** | Uses MediaPipe BlazeFace to alert when more than one face appears in the webcam frame |
| **Gaze tracking** | Uses Face Landmarker iris landmarks + head pose to detect look-away; alerts after **5 continuous seconds** |
| **Edge processing** | WASM + WebGL/GPU via `@mediapipe/tasks-vision` |
| **Privacy-first** | Webcam stream never leaves the browser |

## Quick Start

```bash
npm install
npm run dev
```

Open the URL shown in the terminal (usually `http://localhost:5173`), click **Start Proctoring**, and allow camera access.

## How It Works

```
Webcam → requestAnimationFrame loop
         ├── FaceDetector (BlazeFace) → count faces → multi-face alert
         └── FaceLandmarker → iris position + head yaw → gaze-away timer → alert at 5s
```

### Gaze estimation

Iris center is compared to each eye's horizontal and vertical bounds. Head yaw is estimated from nose vs. cheek landmarks. If the user looks off-screen, looks down at a phone, or turns their head away, a look-away timer starts. An alert fires after 5 seconds of continuous away state.

### Alerts

- **Multiple faces** — immediate alert (3s cooldown between repeats)
- **Gaze away** — after 5s continuous look-away (3s cooldown)

## Tech Stack

- React 19 + Vite 8
- `@mediapipe/tasks-vision` (FaceDetector + FaceLandmarker)
- Models loaded from Google Cloud Storage CDN; WASM from jsDelivr

## Browser Requirements

- Modern Chromium, Firefox, or Safari with WebAssembly and WebGL
- HTTPS or `localhost` for `getUserMedia`
- Webcam permission

## Production Notes

This is a POC. For production you would add:

- Configurable thresholds and exam session management
- Signed audit logs and proctor review dashboard
- Fallback when GPU delegate is unavailable
- Liveness / anti-spoofing checks
- Backend session API (alerts only, not raw video)

## License

MIT
