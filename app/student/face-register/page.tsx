"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { FaceCamera } from "@/components/face-recognition/face-camera"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/lib/store/auth-store"

export default function FaceRegisterPage() {
  const [isRegistering, setIsRegistering] = useState(false)
  const [isComplete, setIsComplete] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()
  const { user, setUser } = useAuthStore()
  const supabase = createClient()

  const handleCapture = async (descriptor: number[]) => {
    setIsRegistering(true)
    setError("")

    try {
      // Check if user already has face embedding
      const { data: existing } = await supabase.from("face_embeddings").select("id").eq("user_id", user?.id).single()

      if (existing) {
        // Update existing embedding
        await supabase
          .from("face_embeddings")
          .update({ embedding: descriptor, updated_at: new Date().toISOString() })
          .eq("user_id", user?.id)
      } else {
        // Insert new embedding
        await supabase.from("face_embeddings").insert({ user_id: user?.id, embedding: descriptor })
      }

      // Update user's face_registered status
      await supabase.from("users").update({ face_registered: true }).eq("id", user?.id)

      // Update local state
      if (user) {
        setUser({ ...user, face_registered: true })
      }

      setIsComplete(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to register face")
    } finally {
      setIsRegistering(false)
    }
  }

  if (isComplete) {
    return (
      <div className="max-w-xl mx-auto">
        <Card>
          <CardContent className="flex flex-col items-center py-12">
            <CheckCircle2 className="h-16 w-16 text-green-500 mb-4" />
            <h2 className="text-2xl font-bold mb-2">Face Registered Successfully!</h2>
            <p className="text-muted-foreground text-center mb-6">
              You can now use face recognition to mark your attendance.
            </p>
            <Button onClick={() => router.push("/student")}>Return to Dashboard</Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Button variant="ghost" onClick={() => router.push("/student")}>
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Dashboard
      </Button>

      <div className="max-w-xl mx-auto">
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Face Registration</CardTitle>
            <CardDescription>Register your face for quick attendance marking</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="p-4 bg-muted rounded-lg">
                <h4 className="font-medium mb-2">Instructions:</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>1. Ensure good lighting on your face</li>
                  <li>2. Remove glasses or face coverings if possible</li>
                  <li>3. Look directly at the camera</li>
                  <li>4. Keep your face centered in the frame</li>
                  <li>5. Click "Capture" when the detection quality is above 50%</li>
                </ul>
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {isRegistering && (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="h-6 w-6 animate-spin mr-2" />
                  <span>Registering your face...</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <FaceCamera mode="register" onCapture={handleCapture} />
      </div>
    </div>
  )
}
