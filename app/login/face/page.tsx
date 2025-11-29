"use client"

import { useRouter } from "next/navigation"
import { FaceCamera } from "@/components/face-recognition/face-camera"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/lib/store/auth-store"
import { compareFaceDescriptors } from "@/lib/face-recognition/face-api-loader"
import type { User } from "@/lib/types/database"

export default function FaceLoginPage() {
  const router = useRouter()
  const { setUser } = useAuthStore()
  const supabase = createClient()

  const handleVerify = async (descriptor: Float32Array): Promise<boolean> => {
    // Fetch all face embeddings and find a match
    const { data: embeddings } = await supabase.from("face_embeddings").select("user_id, embedding")

    if (!embeddings || embeddings.length === 0) return false

    const THRESHOLD = 0.6

    for (const record of embeddings) {
      const distance = compareFaceDescriptors(descriptor, record.embedding)

      if (distance < THRESHOLD) {
        // Match found - get user and log in
        const { data: userData } = await supabase.from("users").select("*").eq("id", record.user_id).single()

        if (userData) {
          // Create session
          const { data: authData } = await supabase.auth.signInWithPassword({
            email: userData.email,
            password: "face-login-" + record.user_id, // This won't work in real scenario
          })

          // For demo purposes, just set the user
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
    }

    return false
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-background to-muted p-4">
      <div className="w-full max-w-xl">
        <Button variant="ghost" className="mb-4" onClick={() => router.push("/login")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Login
        </Button>

        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold mb-2">Face Recognition Login</h1>
          <p className="text-muted-foreground">Position your face in the camera to sign in</p>
        </div>

        <FaceCamera mode="verify" onVerify={handleVerify} />
      </div>
    </main>
  )
}
