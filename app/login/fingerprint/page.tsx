"use client"

import { useRouter } from "next/navigation"
import { FingerprintScanner } from "@/components/face-recognition/fingerprint-scanner"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/lib/store/auth-store"
import type { User } from "@/lib/types/database"

export default function FingerprintLoginPage() {
  const router = useRouter()
  const { setUser } = useAuthStore()
  const supabase = createClient()

  const handleVerify = async (template: string): Promise<boolean> => {
    // In a real app, you'd verify the fingerprint template server-side
    // For demo, we'll simulate verification
    const { data: fingerprints } = await supabase.from("fingerprint_data").select("user_id, template")

    if (!fingerprints || fingerprints.length === 0) return false

    // Simplified matching (in production, use proper biometric matching)
    for (const record of fingerprints) {
      // For demo - assume match if user has registered fingerprint
      const { data: userData } = await supabase.from("users").select("*").eq("id", record.user_id).single()

      if (userData) {
        setUser(userData as User)

        const roleRoutes: Record<string, string> = {
          admin: "/admin",
          teacher: "/teacher",
          student: "/student",
        }

        setTimeout(() => {
          router.push(roleRoutes[userData.role] || "/student")
        }, 1500)

        return true
      }
    }

    return false
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-background to-muted p-4">
      <div className="w-full max-w-md">
        <Button variant="ghost" className="mb-4" onClick={() => router.push("/login")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Login
        </Button>

        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold mb-2">Fingerprint Login</h1>
          <p className="text-muted-foreground">Use your fingerprint to sign in quickly</p>
        </div>

        <FingerprintScanner mode="verify" onVerify={handleVerify} />
      </div>
    </main>
  )
}
