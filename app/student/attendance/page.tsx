"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/lib/store/auth-store"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScanFace, Fingerprint, CheckCircle2, AlertCircle, Loader2 } from "lucide-react"
import { FaceCamera } from "@/components/face-recognition/face-camera"
import { FingerprintScanner } from "@/components/face-recognition/fingerprint-scanner"
import { compareFaceDescriptors } from "@/lib/face-recognition/face-api-loader"
import type { AttendanceSession } from "@/lib/types/database"

export default function StudentAttendancePage() {
  const [activeSessions, setActiveSessions] = useState<AttendanceSession[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [attendanceMarked, setAttendanceMarked] = useState(false)
  const [error, setError] = useState("")
  const { user } = useAuthStore()
  const supabase = createClient()

  useEffect(() => {
    if (user) {
      fetchActiveSessions()
    }
  }, [user])

  const fetchActiveSessions = async () => {
    setIsLoading(true)

    // Get active sessions for student's class
    const { data } = await supabase
      .from("attendance_sessions")
      .select("*, classes(class_name)")
      .eq("class_id", user?.class_id)
      .eq("is_active", true)

    if (data) setActiveSessions(data)
    setIsLoading(false)
  }

  const handleFaceVerify = async (descriptor: Float32Array): Promise<boolean> => {
    if (!user?.id) return false

    // Get user's stored face embedding
    const { data: embedding } = await supabase
      .from("face_embeddings")
      .select("embedding")
      .eq("user_id", user.id)
      .single()

    if (!embedding) {
      setError("Face not registered. Please register your face first.")
      return false
    }

    const distance = compareFaceDescriptors(descriptor, embedding.embedding)
    const THRESHOLD = 0.6

    if (distance < THRESHOLD) {
      // Face matched - mark attendance
      await markAttendance("face")
      return true
    }

    setError("Face not recognized. Please try again.")
    return false
  }

  const handleFingerprintVerify = async (template: string): Promise<boolean> => {
    if (!user?.id) return false

    // For demo purposes, just mark attendance if fingerprint is registered
    if (user.fingerprint_registered) {
      await markAttendance("fingerprint")
      return true
    }

    setError("Fingerprint not registered. Please register first.")
    return false
  }

  const markAttendance = async (method: "face" | "fingerprint") => {
    if (activeSessions.length === 0) {
      setError("No active attendance session")
      return
    }

    const session = activeSessions[0]

    // Check if already marked
    const { data: existing } = await supabase
      .from("attendance")
      .select("id, status")
      .eq("user_id", user?.id)
      .eq("session_id", session.id)
      .single()

    if (existing && existing.status === "present") {
      setError("Attendance already marked for this session")
      return
    }

    // Check if late
    const sessionStart = new Date(session.start_time)
    const now = new Date()
    const diffMinutes = (now.getTime() - sessionStart.getTime()) / (1000 * 60)
    const status = diffMinutes > 15 ? "late" : "present"

    if (existing) {
      await supabase
        .from("attendance")
        .update({
          status,
          marked_by: method,
          check_in_time: new Date().toISOString(),
        })
        .eq("id", existing.id)
    } else {
      await supabase.from("attendance").insert({
        user_id: user?.id,
        class_id: user?.class_id,
        session_id: session.id,
        date: new Date().toISOString().split("T")[0],
        status,
        marked_by: method,
        check_in_time: new Date().toISOString(),
      })
    }

    setAttendanceMarked(true)
    setError("")
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (attendanceMarked) {
    return (
      <div className="max-w-md mx-auto">
        <Card>
          <CardContent className="flex flex-col items-center py-12">
            <CheckCircle2 className="h-16 w-16 text-green-500 mb-4" />
            <h2 className="text-2xl font-bold mb-2">Attendance Marked!</h2>
            <p className="text-muted-foreground text-center mb-6">Your attendance has been recorded successfully.</p>
            <Button onClick={() => setAttendanceMarked(false)}>Mark Another Session</Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Mark Attendance</h1>
        <p className="text-muted-foreground">Use face recognition or fingerprint to mark your attendance</p>
      </div>

      {/* Active Sessions */}
      {activeSessions.length > 0 ? (
        <Card className="border-green-500">
          <CardContent className="flex items-center gap-4 py-4">
            <div className="h-3 w-3 rounded-full bg-green-500 animate-pulse" />
            <div>
              <p className="font-medium">Active Session: {(activeSessions[0] as any).classes?.class_name}</p>
              <p className="text-sm text-muted-foreground">
                Started at {new Date(activeSessions[0].start_time).toLocaleTimeString()}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            No active attendance session for your class. Please wait for your teacher to start a session.
          </AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Biometric Options */}
      {activeSessions.length > 0 && (
        <Tabs defaultValue="face" className="max-w-xl mx-auto">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="face" className="gap-2">
              <ScanFace className="h-4 w-4" />
              Face Recognition
            </TabsTrigger>
            <TabsTrigger value="fingerprint" className="gap-2">
              <Fingerprint className="h-4 w-4" />
              Fingerprint
            </TabsTrigger>
          </TabsList>

          <TabsContent value="face" className="mt-6">
            {user?.face_registered ? (
              <FaceCamera mode="verify" onVerify={handleFaceVerify} />
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center py-8">
                  <ScanFace className="h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground mb-4">Face not registered</p>
                  <Button asChild>
                    <a href="/student/face-register">Register Face</a>
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="fingerprint" className="mt-6">
            {user?.fingerprint_registered ? (
              <FingerprintScanner mode="verify" onVerify={handleFingerprintVerify} />
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center py-8">
                  <Fingerprint className="h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground mb-4">Fingerprint not registered</p>
                  <Button asChild>
                    <a href="/student/fingerprint">Register Fingerprint</a>
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}
