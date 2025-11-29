"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { FingerprintScanner } from "@/components/face-recognition/fingerprint-scanner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/lib/store/auth-store"

export default function FingerprintRegisterPage() {
  const [isRegistering, setIsRegistering] = useState(false)
  const [isComplete, setIsComplete] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()
  const { user, setUser } = useAuthStore()
  const supabase = createClient()

  const handleCapture = async (template: string) => {
    setIsRegistering(true)
    setError("")

    try {
      // Check if user already has fingerprint data
      const { data: existing } = await supabase.from("fingerprint_data").select("id").eq("user_id", user?.id).single()

      if (existing) {
        // Update existing template
        await supabase
          .from("fingerprint_data")
          .update({ template, updated_at: new Date().toISOString() })
          .eq("user_id", user?.id)
      } else {
        // Insert new template
        await supabase.from("fingerprint_data").insert({ user_id: user?.id, template })
      }

      // Update user's fingerprint_registered status
      await supabase.from("users").update({ fingerprint_registered: true }).eq("id", user?.id)

      // Update local state
      if (user) {
        setUser({ ...user, fingerprint_registered: true })
      }

      setIsComplete(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to register fingerprint")
    } finally {
      setIsRegistering(false)
    }
  }

  if (isComplete) {
    return (
      <div className="max-w-md mx-auto">
        <Card>
          <CardContent className="flex flex-col items-center py-12">
            <CheckCircle2 className="h-16 w-16 text-green-500 mb-4" />
            <h2 className="text-2xl font-bold mb-2">Fingerprint Registered!</h2>
            <p className="text-muted-foreground text-center mb-6">
              You can now use fingerprint to mark your attendance.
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

      <div className="max-w-md mx-auto">
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Fingerprint Registration</CardTitle>
            <CardDescription>Register your fingerprint for quick attendance marking</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-2">Requirements:</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>- Device with fingerprint sensor</li>
                <li>- Fingerprint already registered on device</li>
                <li>- Browser with WebAuthn support</li>
              </ul>
            </div>

            {error && (
              <Alert variant="destructive" className="mt-4">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {isRegistering && (
              <div className="flex items-center justify-center py-4 mt-4">
                <Loader2 className="h-6 w-6 animate-spin mr-2" />
                <span>Registering...</span>
              </div>
            )}
          </CardContent>
        </Card>

        <FingerprintScanner mode="register" onCapture={handleCapture} />
      </div>
    </div>
  )
}
