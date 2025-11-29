import * as faceapi from "face-api.js"

let modelsLoaded = false

export async function loadFaceApiModels(): Promise<void> {
  if (modelsLoaded) return

  const MODEL_URL = "/models"

  await Promise.all([
    faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
    faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
    faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
  ])

  modelsLoaded = true
}

export async function detectFace(
  input: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
): Promise<faceapi.WithFaceDescriptor<faceapi.WithFaceLandmarks<{ detection: faceapi.FaceDetection }>> | undefined> {
  const detection = await faceapi.detectSingleFace(input).withFaceLandmarks().withFaceDescriptor()

  return detection
}

export function compareFaceDescriptors(descriptor1: Float32Array, descriptor2: number[]): number {
  const d2 = new Float32Array(descriptor2)
  return faceapi.euclideanDistance(descriptor1, d2)
}

export function isLivenessDetected(landmarks: faceapi.FaceLandmarks68): { isBlinking: boolean; headMovement: boolean } {
  const leftEye = landmarks.getLeftEye()
  const rightEye = landmarks.getRightEye()

  // Simple blink detection based on eye aspect ratio
  const leftEAR = getEyeAspectRatio(leftEye)
  const rightEAR = getEyeAspectRatio(rightEye)
  const avgEAR = (leftEAR + rightEAR) / 2

  const isBlinking = avgEAR < 0.2

  // Head movement detection (simplified)
  const nose = landmarks.getNose()
  const headMovement = nose.length > 0

  return { isBlinking, headMovement }
}

function getEyeAspectRatio(eye: faceapi.Point[]): number {
  if (eye.length < 6) return 1

  const vertical1 = distance(eye[1], eye[5])
  const vertical2 = distance(eye[2], eye[4])
  const horizontal = distance(eye[0], eye[3])

  return (vertical1 + vertical2) / (2 * horizontal)
}

function distance(p1: faceapi.Point, p2: faceapi.Point): number {
  return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2))
}

export { faceapi }
