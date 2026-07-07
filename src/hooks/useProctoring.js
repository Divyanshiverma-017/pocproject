import { useCallback, useEffect, useRef, useState } from 'react';
import { FaceDetector, FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import { getGazeDebugInfo, isLookingAway } from '../utils/gazeUtils';

const WASM_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm';
const FACE_DETECTOR_MODEL =
  'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';
const FACE_LANDMARKER_MODEL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

const LOOK_AWAY_MS = 5000;
const ALERT_COOLDOWN_MS = 3000;

export function useProctoring() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const faceDetectorRef = useRef(null);
  const faceLandmarkerRef = useRef(null);
  const lookAwayStartRef = useRef(null);
  const lastGazeAlertRef = useRef(0);
  const lastMultiFaceAlertRef = useRef(0);
  const isRunningRef = useRef(false);

  const [status, setStatus] = useState('idle');
  const [error, setError] = useState(null);
  const [faceCount, setFaceCount] = useState(0);
  const [gazeState, setGazeState] = useState('unknown');
  const [lookAwaySeconds, setLookAwaySeconds] = useState(0);
  const [gazeDebug, setGazeDebug] = useState({});
  const [alerts, setAlerts] = useState([]);
  const [isActive, setIsActive] = useState(false);

  const pushAlert = useCallback((type, message) => {
    const entry = {
      id: `${type}-${Date.now()}`,
      type,
      message,
      timestamp: new Date().toLocaleTimeString(),
    };
    setAlerts((prev) => [entry, ...prev].slice(0, 20));
  }, []);

  const drawDetections = useCallback((detections, video, canvas) => {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const detection of detections) {
      const box = detection.boundingBox;
      if (!box) continue;

      const x = box.originX;
      const y = box.originY;
      const w = box.width;
      const h = box.height;

      ctx.strokeStyle = detections.length > 1 ? '#ef4444' : '#22c55e';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, w, h);

      ctx.fillStyle = detections.length > 1 ? '#ef4444' : '#22c55e';
      ctx.font = '14px system-ui, sans-serif';
      ctx.fillText(
        detections.length > 1 ? 'Extra face' : 'Face',
        x,
        y > 20 ? y - 8 : y + h + 16
      );
    }
  }, []);

  const processFrame = useCallback(() => {
    if (!isRunningRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const faceDetector = faceDetectorRef.current;
    const faceLandmarker = faceLandmarkerRef.current;

    if (!video || !canvas || !faceDetector || video.readyState < 2) {
      rafRef.current = requestAnimationFrame(processFrame);
      return;
    }

    const now = performance.now();
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const detectionResult = faceDetector.detectForVideo(video, now);
    const detections = detectionResult.detections ?? [];
    const count = detections.length;

    setFaceCount(count);
    drawDetections(detections, video, canvas);

    if (count > 1 && now - lastMultiFaceAlertRef.current > ALERT_COOLDOWN_MS) {
      lastMultiFaceAlertRef.current = now;
      pushAlert('multiple_faces', `${count} faces detected — only one person allowed.`);
    }

    let away = count === 0;

    if (count >= 1 && faceLandmarker) {
      const landmarkResult = faceLandmarker.detectForVideo(video, now);
      const landmarks = landmarkResult.faceLandmarks?.[0];

      if (landmarks) {
        away = isLookingAway(landmarks);
        setGazeDebug(getGazeDebugInfo(landmarks));
      } else {
        away = true;
        setGazeDebug({});
      }
    }

    if (away) {
      if (!lookAwayStartRef.current) {
        lookAwayStartRef.current = now;
      }
      const elapsed = now - lookAwayStartRef.current;
      setLookAwaySeconds(Math.min(LOOK_AWAY_MS, elapsed) / 1000);
      setGazeState('away');

      if (elapsed >= LOOK_AWAY_MS && now - lastGazeAlertRef.current > ALERT_COOLDOWN_MS) {
        lastGazeAlertRef.current = now;
        pushAlert('gaze', 'Looked away from screen for more than 5 seconds.');
      }
    } else {
      lookAwayStartRef.current = null;
      setLookAwaySeconds(0);
      setGazeState('focused');
    }

    rafRef.current = requestAnimationFrame(processFrame);
  }, [drawDetections, pushAlert]);

  const initModels = useCallback(async () => {
    setStatus('loading');
    setError(null);

    try {
      const vision = await FilesetResolver.forVisionTasks(WASM_CDN);

      faceDetectorRef.current = await FaceDetector.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: FACE_DETECTOR_MODEL,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        minDetectionConfidence: 0.5,
        minSuppressionThreshold: 0.3,
      });

      faceLandmarkerRef.current = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: FACE_LANDMARKER_MODEL,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numFaces: 1,
        outputFaceBlendshapes: false,
        outputFacialTransformationMatrixes: false,
      });

      setStatus('ready');
      return true;
    } catch (err) {
      setError(err.message ?? 'Failed to load MediaPipe models.');
      setStatus('error');
      return false;
    }
  }, []);

  const start = useCallback(async () => {
    const ready = faceDetectorRef.current ? true : await initModels();
    if (!ready) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });

      const video = videoRef.current;
      if (!video) return;

      video.srcObject = stream;
      await video.play();

      isRunningRef.current = true;
      setIsActive(true);
      setStatus('monitoring');
      rafRef.current = requestAnimationFrame(processFrame);
    } catch (err) {
      setError(
        err.name === 'NotAllowedError'
          ? 'Camera permission denied. Please allow webcam access.'
          : err.message ?? 'Could not access webcam.'
      );
      setStatus('error');
    }
  }, [initModels, processFrame]);

  const stop = useCallback(() => {
    isRunningRef.current = false;

    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const video = videoRef.current;
    if (video?.srcObject) {
      video.srcObject.getTracks().forEach((track) => track.stop());
      video.srcObject = null;
    }

    lookAwayStartRef.current = null;
    setIsActive(false);
    setFaceCount(0);
    setGazeState('unknown');
    setLookAwaySeconds(0);
    setStatus(faceDetectorRef.current ? 'ready' : 'idle');

    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  useEffect(() => {
    return () => {
      isRunningRef.current = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      const video = videoRef.current;
      if (video?.srcObject) {
        video.srcObject.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const clearAlerts = useCallback(() => setAlerts([]), []);

  return {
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
    lookAwayThreshold: LOOK_AWAY_MS / 1000,
  };
}
