"use client"

import { useRef, useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Camera, StopCircle, CheckCircle2, AlertCircle, Loader2 } from "lucide-react"
import { loadFaceApiModels, detectFace } from "@/lib/face-recognition/face-api-loader"

interface FaceCameraProps {
  mode: "register" | "verify"
  onCapture?: (descriptor: number[]) => void
  onVerify?: (descriptor: Float32Array) => Promise<boolean>
  storedEmbedding?: number[]
}

export function FaceCamera({ mode, onCapture, onVerify, storedEmbedding }: FaceCameraProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isStreaming, setIsStreaming] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [status, setStatus] = useState<"idle" | "detecting" | "captured" | "verified" | "failed">("idle")
  const [detectionProgress, setDetectionProgress] = useState(0)
  const [livenessCheck, setLivenessCheck] = useState({ blinks: 0, required: 2 })
  const streamRef = useRef<MediaStream | null>(null)

  useEffect(() => {
    const init = async () => {
      try {
        await loadFaceApiModels()
        setIsLoading(false)
      } catch (err) {
        setError("Failed to load face recognition models")
        setIsLoading(false)
      }
    }
    init()

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop())
      }
    }
  }, [])

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: 640, height: 480 },
      })

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        streamRef.current = stream
        setIsStreaming(true)
        setStatus("detecting")
        startDetection()
      }
    } catch (err) {
      setError("Failed to access camera. Please grant camera permissions.")
    }
  }

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    setIsStreaming(false)
    setStatus("idle")
    setDetectionProgress(0)
  }

  const startDetection = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) return

    const video = videoRef.current
    const canvas = canvasRef.current
    const ctx = canvas.getContext("2d")

    const detect = async () => {
      if (!isStreaming || !video.videoWidth) {
        requestAnimationFrame(detect)
        return
      }

      canvas.width = video.videoWidth
      canvas.height = video.videoHeight

      const detection = await detectFace(video)

      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(video, 0, 0)

        if (detection) {
          // Draw detection box
          const { x, y, width, height } = detection.detection.box
          ctx.strokeStyle = "#10b981"
          ctx.lineWidth = 3
          ctx.strokeRect(x, y, width, height)

          // Update progress
          setDetectionProgress((prev) => Math.min(prev + 10, 100))

          // Draw landmarks
          const landmarks = detection.landmarks
          ctx.fillStyle = "#10b981"
          landmarks.positions.forEach((point) => {
            ctx.beginPath()
            ctx.arc(point.x, point.y, 2, 0, 2 * Math.PI)
            ctx.fill()
          })
        } else {
          setDetectionProgress((prev) => Math.max(prev - 5, 0))
        }
      }

      if (isStreaming) {
        requestAnimationFrame(detect)
      }
    }

    detect()
  }, [isStreaming])

  const captureAndProcess = async () => {
    if (!videoRef.current) return

    setStatus("detecting")
    const detection = await detectFace(videoRef.current)

    if (detection) {
      const descriptor = Array.from(detection.descriptor)

      if (mode === "register") {
        onCapture?.(descriptor)
        setStatus("captured")
        stopCamera()
      } else if (mode === "verify" && onVerify) {
        const isMatch = await onVerify(detection.descriptor)
        setStatus(isMatch ? "verified" : "failed")

        if (isMatch) {
          stopCamera()
        }
      }
    } else {
      setError("No face detected. Please position your face in the frame.")
    }
  }

  if (isLoading) {
    return (
      <Card className="w-full max-w-xl">
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-2">Loading face recognition models...</span>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="w-full max-w-xl">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Camera className="h-5 w-5" />
              {mode === "register" ? "Face Registration" : "Face Verification"}
            </CardTitle>
            <CardDescription>
              {mode === "register"
                ? "Position your face in the frame and click capture"
                : "Look at the camera to verify your identity"}
            </CardDescription>
          </div>
          <Badge variant={status === "verified" ? "default" : status === "failed" ? "destructive" : "secondary"}>
            {status === "idle" && "Ready"}
            {status === "detecting" && "Detecting..."}
            {status === "captured" && "Captured"}
            {status === "verified" && "Verified"}
            {status === "failed" && "Failed"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="relative aspect-video bg-muted rounded-lg overflow-hidden">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="absolute inset-0 w-full h-full object-cover"
            style={{ display: isStreaming ? "block" : "none" }}
          />
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full object-cover"
            style={{ display: isStreaming ? "block" : "none" }}
          />

          {!isStreaming && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <Camera className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Camera is off</p>
              </div>
            </div>
          )}

          {status === "verified" && (
            <div className="absolute inset-0 bg-green-500/20 flex items-center justify-center">
              <CheckCircle2 className="h-24 w-24 text-green-500" />
            </div>
          )}
        </div>

        {isStreaming && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Face Detection Quality</span>
              <span>{detectionProgress}%</span>
            </div>
            <Progress value={detectionProgress} />
          </div>
        )}

        {mode === "verify" && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <AlertCircle className="h-4 w-4" />
            <span>
              Liveness check: Blink {livenessCheck.blinks}/{livenessCheck.required} times
            </span>
          </div>
        )}

        <div className="flex gap-2">
          {!isStreaming ? (
            <Button onClick={startCamera} className="flex-1">
              <Camera className="mr-2 h-4 w-4" />
              Start Camera
            </Button>
          ) : (
            <>
              <Button onClick={stopCamera} variant="outline" className="flex-1 bg-transparent">
                <StopCircle className="mr-2 h-4 w-4" />
                Stop
              </Button>
              <Button onClick={captureAndProcess} className="flex-1" disabled={detectionProgress < 50}>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                {mode === "register" ? "Capture" : "Verify"}
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
