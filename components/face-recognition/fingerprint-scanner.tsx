"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Fingerprint, CheckCircle2, AlertCircle, Loader2, XCircle } from "lucide-react"

interface FingerprintScannerProps {
  mode: "register" | "verify"
  onCapture?: (template: string) => void
  onVerify?: (template: string) => Promise<boolean>
}

export function FingerprintScanner({ mode, onCapture, onVerify }: FingerprintScannerProps) {
  const [isSupported, setIsSupported] = useState(false)
  const [isScanning, setIsScanning] = useState(false)
  const [status, setStatus] = useState<"idle" | "scanning" | "captured" | "verified" | "failed">("idle")
  const [error, setError] = useState("")
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    // Check for WebAuthn support (fingerprint/biometric)
    const checkSupport = async () => {
      if (window.PublicKeyCredential) {
        const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
        setIsSupported(available)
      }
    }
    checkSupport()
  }, [])

  const startScan = async () => {
    if (!isSupported) {
      setError("Fingerprint authentication is not supported on this device")
      return
    }

    setIsScanning(true)
    setStatus("scanning")
    setError("")
    setProgress(0)

    // Simulate scanning progress
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(progressInterval)
          return 100
        }
        return prev + 10
      })
    }, 200)

    try {
      // WebAuthn challenge for fingerprint
      const challenge = new Uint8Array(32)
      crypto.getRandomValues(challenge)

      if (mode === "register") {
        // Create credential for registration
        const credential = await navigator.credentials.create({
          publicKey: {
            challenge,
            rp: {
              name: "Smart Attendance",
              id: window.location.hostname,
            },
            user: {
              id: new Uint8Array(16),
              name: "user@example.com",
              displayName: "User",
            },
            pubKeyCredParams: [
              { type: "public-key", alg: -7 },
              { type: "public-key", alg: -257 },
            ],
            authenticatorSelection: {
              authenticatorAttachment: "platform",
              userVerification: "required",
            },
            timeout: 60000,
          },
        })

        if (credential) {
          const template = btoa(
            JSON.stringify({
              id: credential.id,
              type: credential.type,
              timestamp: Date.now(),
            }),
          )

          onCapture?.(template)
          setStatus("captured")
        }
      } else {
        // Get credential for verification
        const credential = await navigator.credentials.get({
          publicKey: {
            challenge,
            timeout: 60000,
            userVerification: "required",
          },
        })

        if (credential && onVerify) {
          const template = btoa(
            JSON.stringify({
              id: credential.id,
              type: credential.type,
              timestamp: Date.now(),
            }),
          )

          const isMatch = await onVerify(template)
          setStatus(isMatch ? "verified" : "failed")
        }
      }
    } catch (err) {
      if (err instanceof Error) {
        if (err.name === "NotAllowedError") {
          setError("Fingerprint scan was cancelled or denied")
        } else {
          setError(err.message)
        }
      }
      setStatus("failed")
    } finally {
      clearInterval(progressInterval)
      setIsScanning(false)
      setProgress(100)
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Fingerprint className="h-5 w-5" />
              {mode === "register" ? "Fingerprint Registration" : "Fingerprint Verification"}
            </CardTitle>
            <CardDescription>
              {mode === "register"
                ? "Register your fingerprint for quick attendance"
                : "Verify your identity with fingerprint"}
            </CardDescription>
          </div>
          <Badge variant={status === "verified" ? "default" : status === "failed" ? "destructive" : "secondary"}>
            {status === "idle" && "Ready"}
            {status === "scanning" && "Scanning..."}
            {status === "captured" && "Registered"}
            {status === "verified" && "Verified"}
            {status === "failed" && "Failed"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {!isSupported && (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Fingerprint authentication is not available on this device. Please use face recognition or password login.
            </AlertDescription>
          </Alert>
        )}

        <div className="flex justify-center">
          <div
            className={`relative w-32 h-32 rounded-full flex items-center justify-center transition-all duration-300 ${
              status === "scanning"
                ? "bg-primary/10 animate-pulse"
                : status === "verified"
                  ? "bg-green-500/10"
                  : status === "failed"
                    ? "bg-red-500/10"
                    : "bg-muted"
            }`}
          >
            {status === "scanning" && <Loader2 className="h-16 w-16 text-primary animate-spin" />}
            {status === "verified" && <CheckCircle2 className="h-16 w-16 text-green-500" />}
            {status === "failed" && <XCircle className="h-16 w-16 text-red-500" />}
            {(status === "idle" || status === "captured") && (
              <Fingerprint
                className={`h-16 w-16 ${status === "captured" ? "text-green-500" : "text-muted-foreground"}`}
              />
            )}
          </div>
        </div>

        {isScanning && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Scanning...</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} />
          </div>
        )}

        <Button onClick={startScan} className="w-full" disabled={isScanning || !isSupported}>
          {isScanning ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Scanning...
            </>
          ) : (
            <>
              <Fingerprint className="mr-2 h-4 w-4" />
              {mode === "register" ? "Register Fingerprint" : "Scan Fingerprint"}
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  )
}
