/**
 * Face Detection Utilities using face-api.js
 *
 * For the MVP demo, most detection is simulated.
 * In production, this would use actual face-api.js models for:
 * - Face detection
 * - Face landmark detection
 * - Face expression recognition (for liveness checks)
 * - Face descriptor generation (for matching)
 */

// Model loading status
let modelsLoaded = false;

// Thresholds
export const FACE_MATCH_THRESHOLD = 0.6; // Minimum similarity score for a match
export const LIVENESS_CONFIDENCE_THRESHOLD = 0.7;

/**
 * Load face-api.js models
 * In production, download models to /public/models/ and load them here
 */
export async function loadModels(): Promise<boolean> {
  if (modelsLoaded) return true;

  try {
    // In production:
    // await faceapi.nets.tinyFaceDetector.loadFromUri('/models');
    // await faceapi.nets.faceLandmark68Net.loadFromUri('/models');
    // await faceapi.nets.faceRecognitionNet.loadFromUri('/models');
    // await faceapi.nets.faceExpressionNet.loadFromUri('/models');

    modelsLoaded = true;
    return true;
  } catch (error) {
    console.error('Failed to load face detection models:', error);
    return false;
  }
}

/**
 * Detect faces in an image
 */
export async function detectFaces(
  imageElement: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement
): Promise<DetectionResult[]> {
  void imageElement;
  // In production, use face-api.js:
  // const detections = await faceapi
  //   .detectAllFaces(imageElement, new faceapi.TinyFaceDetectorOptions())
  //   .withFaceLandmarks()
  //   .withFaceExpressions()
  //   .withFaceDescriptors();

  // For demo, simulate detection
  return [
    {
      confidence: 0.95,
      boundingBox: { x: 100, y: 50, width: 200, height: 250 },
      landmarks: null,
      expressions: { neutral: 0.7, happy: 0.2, surprised: 0.1 },
      descriptor: generateMockDescriptor(),
    },
  ];
}

/**
 * Validate photo quality for ID photo
 */
export interface PhotoValidation {
  isValid: boolean;
  hasSingleFace: boolean;
  isCentered: boolean;
  hasGoodLighting: boolean;
  message?: string;
}

export async function validateIdPhoto(
  imageElement: HTMLImageElement | HTMLCanvasElement
): Promise<PhotoValidation> {
  const detections = await detectFaces(imageElement);

  if (detections.length === 0) {
    return {
      isValid: false,
      hasSingleFace: false,
      isCentered: false,
      hasGoodLighting: false,
      message: 'No face detected. Please ensure your face is clearly visible.',
    };
  }

  if (detections.length > 1) {
    return {
      isValid: false,
      hasSingleFace: false,
      isCentered: false,
      hasGoodLighting: true,
      message: 'Multiple faces detected. Please ensure only your face is in the photo.',
    };
  }

  // Check if face is centered (simplified)
  const face = detections[0];
  const imageWidth = imageElement.width;
  const imageHeight = imageElement.height;
  const faceCenter = {
    x: face.boundingBox.x + face.boundingBox.width / 2,
    y: face.boundingBox.y + face.boundingBox.height / 2,
  };

  const isCentered =
    Math.abs(faceCenter.x - imageWidth / 2) < imageWidth * 0.2 &&
    Math.abs(faceCenter.y - imageHeight / 2) < imageHeight * 0.2;

  // For demo, assume good lighting
  const hasGoodLighting = true;

  return {
    isValid: isCentered && hasGoodLighting,
    hasSingleFace: true,
    isCentered,
    hasGoodLighting,
    message: !isCentered
      ? 'Please center your face in the frame.'
      : undefined,
  };
}

/**
 * Detect liveness action (blink or smile)
 */
export interface LivenessCheckResult {
  detected: boolean;
  action: 'blink' | 'smile';
  confidence: number;
}

export async function checkLivenessAction(
  imageElement: HTMLVideoElement | HTMLCanvasElement,
  action: 'blink' | 'smile'
): Promise<LivenessCheckResult> {
  const detections = await detectFaces(imageElement);

  if (detections.length === 0) {
    return { detected: false, action, confidence: 0 };
  }

  const expressions = detections[0].expressions;

  if (action === 'smile') {
    // Check for happy expression
    const smileConfidence = expressions.happy || 0;
    return {
      detected: smileConfidence > LIVENESS_CONFIDENCE_THRESHOLD,
      action,
      confidence: smileConfidence,
    };
  }

  // For blink detection, would need to track eye aspect ratio over time
  // Simplified for demo
  return {
    detected: true,
    action,
    confidence: 0.85,
  };
}

/**
 * Generate face embedding/descriptor
 */
export async function generateFaceDescriptor(
  imageElement: HTMLImageElement | HTMLCanvasElement
): Promise<Float32Array | null> {
  const detections = await detectFaces(imageElement);

  if (detections.length === 0) {
    return null;
  }

  return detections[0].descriptor;
}

/**
 * Compare two face descriptors and return similarity score
 */
export function compareFaces(
  descriptor1: Float32Array,
  descriptor2: Float32Array
): number {
  // Euclidean distance
  let sum = 0;
  for (let i = 0; i < descriptor1.length; i++) {
    const diff = descriptor1[i] - descriptor2[i];
    sum += diff * diff;
  }
  const distance = Math.sqrt(sum);

  // Convert distance to similarity score (0-1)
  // face-api.js typically uses threshold of 0.6
  // Distance of 0 = perfect match (similarity 1)
  // Distance of 1 = different faces (similarity ~0)
  return Math.max(0, 1 - distance);
}

// Types
interface DetectionResult {
  confidence: number;
  boundingBox: { x: number; y: number; width: number; height: number };
  landmarks: null; // Would be FaceLandmarks68 in production
  expressions: Record<string, number>;
  descriptor: Float32Array;
}

// Helper to generate mock descriptor for demo
function generateMockDescriptor(): Float32Array {
  const descriptor = new Float32Array(128);
  for (let i = 0; i < 128; i++) {
    descriptor[i] = (Math.random() - 0.5) * 2;
  }
  // Normalize
  let norm = 0;
  for (let i = 0; i < 128; i++) {
    norm += descriptor[i] * descriptor[i];
  }
  norm = Math.sqrt(norm);
  for (let i = 0; i < 128; i++) {
    descriptor[i] /= norm;
  }
  return descriptor;
}
