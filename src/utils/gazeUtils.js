/**
 * Gaze estimation from MediaPipe Face Landmarker iris landmarks.
 * Iris indices: right 468-472, left 473-477.
 */

const RIGHT_IRIS = [468, 469, 470, 471, 472];
const LEFT_IRIS = [473, 474, 475, 476, 477];

const RIGHT_EYE = { outer: 33, inner: 133, top: 159, bottom: 145 };
const LEFT_EYE = { outer: 362, inner: 263, top: 386, bottom: 374 };

function avgPoint(landmarks, indices) {
  let x = 0;
  let y = 0;
  for (const i of indices) {
    x += landmarks[i].x;
    y += landmarks[i].y;
  }
  return { x: x / indices.length, y: y / indices.length };
}

function irisHorizontalRatio(landmarks, irisIndices, outerIdx, innerIdx) {
  const iris = avgPoint(landmarks, irisIndices);
  const outer = landmarks[outerIdx];
  const inner = landmarks[innerIdx];
  const eyeWidth = Math.hypot(inner.x - outer.x, inner.y - outer.y);
  if (eyeWidth < 1e-6) return 0.5;

  const dx = inner.x - outer.x;
  const dy = inner.y - outer.y;
  const t = ((iris.x - outer.x) * dx + (iris.y - outer.y) * dy) / (eyeWidth * eyeWidth);
  return Math.max(0, Math.min(1, t));
}

function irisVerticalRatio(landmarks, irisIndices, topIdx, bottomIdx) {
  const iris = avgPoint(landmarks, irisIndices);
  const top = landmarks[topIdx];
  const bottom = landmarks[bottomIdx];
  const eyeHeight = Math.hypot(bottom.x - top.x, bottom.y - top.y);
  if (eyeHeight < 1e-6) return 0.5;

  const dy = bottom.y - top.y;
  const dx = bottom.x - top.x;
  const t = ((iris.y - top.y) * dy + (iris.x - top.x) * dx) / (eyeHeight * eyeHeight);
  return Math.max(0, Math.min(1, t));
}

/**
 * Returns true when the user appears to be looking away from the screen.
 * Thresholds tuned for a typical laptop webcam at arm's length.
 */
export function isLookingAway(landmarks) {
  if (!landmarks || landmarks.length < 478) return true;

  const rightH = irisHorizontalRatio(landmarks, RIGHT_IRIS, RIGHT_EYE.outer, RIGHT_EYE.inner);
  const leftH = irisHorizontalRatio(landmarks, LEFT_IRIS, LEFT_EYE.outer, LEFT_EYE.inner);
  const rightV = irisVerticalRatio(landmarks, RIGHT_IRIS, RIGHT_EYE.top, RIGHT_EYE.bottom);
  const leftV = irisVerticalRatio(landmarks, LEFT_IRIS, LEFT_EYE.top, LEFT_EYE.bottom);

  const avgH = (rightH + leftH) / 2;
  const avgV = (rightV + leftV) / 2;

  const H_MIN = 0.36;
  const H_MAX = 0.64;
  const V_MIN = 0.32;
  const V_MAX = 0.68;

  const horizontalAway = avgH < H_MIN || avgH > H_MAX;
  const verticalAway = avgV < V_MIN || avgV > V_MAX;

  const nose = landmarks[1];
  const leftCheek = landmarks[234];
  const rightCheek = landmarks[454];
  const faceCenterX = (leftCheek.x + rightCheek.x) / 2;
  const headYaw = Math.abs(nose.x - faceCenterX);
  const headTurned = headYaw > 0.045;

  return horizontalAway || verticalAway || headTurned;
}

export function getGazeDebugInfo(landmarks) {
  if (!landmarks || landmarks.length < 478) {
    return { avgH: null, avgV: null, headYaw: null };
  }

  const rightH = irisHorizontalRatio(landmarks, RIGHT_IRIS, RIGHT_EYE.outer, RIGHT_EYE.inner);
  const leftH = irisHorizontalRatio(landmarks, LEFT_IRIS, LEFT_EYE.outer, LEFT_EYE.inner);
  const rightV = irisVerticalRatio(landmarks, RIGHT_IRIS, RIGHT_EYE.top, RIGHT_EYE.bottom);
  const leftV = irisVerticalRatio(landmarks, LEFT_IRIS, LEFT_EYE.top, LEFT_EYE.bottom);

  const nose = landmarks[1];
  const leftCheek = landmarks[234];
  const rightCheek = landmarks[454];
  const faceCenterX = (leftCheek.x + rightCheek.x) / 2;

  return {
    avgH: ((rightH + leftH) / 2).toFixed(2),
    avgV: ((rightV + leftV) / 2).toFixed(2),
    headYaw: Math.abs(nose.x - faceCenterX).toFixed(3),
  };
}
