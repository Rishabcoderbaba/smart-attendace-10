"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/lib/store/auth-store"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PlayCircle, StopCircle, UserCheck, UserX, Clock, Loader2, Camera } from "lucide-react"
import { FaceCamera } from "@/components/face-recognition/face-camera"
import { compareFaceDescriptors } from "@/lib/face-recognition/face-api-loader"
import type { Class, User, AttendanceSession, Attendance, AttendanceStatus } from "@/lib/types/database"

export default function TeacherAttendancePage() {
  const [classes, setClasses] = useState<Class[]>([])
  const [selectedClass, setSelectedClass] = useState<string>("")
  const [students, setStudents] = useState<User[]>([])
  const [activeSession, setActiveSession] = useState<AttendanceSession | null>(null)
  const [attendanceRecords, setAttendanceRecords] = useState<Attendance[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showFaceCamera, setShowFaceCamera] = useState(false)
  const { user } = useAuthStore()
  const supabase = createClient()

  useEffect(() => {
    if (user) {
      fetchClasses()
    }
  }, [user])

  useEffect(() => {
    if (selectedClass) {
      fetchStudents()
      checkActiveSession()
    }
  }, [selectedClass])

  const fetchClasses = async () => {
    const { data } = await supabase.from("classes").select("*").eq("teacher_id", user?.id)

    if (data) {
      setClasses(data)
      if (data.length > 0) {
        setSelectedClass(data[0].id)
      }
    }
    setIsLoading(false)
  }

  const fetchStudents = async () => {
    const { data } = await supabase.from("users").select("*").eq("class_id", selectedClass).eq("role", "student")

    if (data) setStudents(data)
  }

  const checkActiveSession = async () => {
    const { data } = await supabase
      .from("attendance_sessions")
      .select("*")
      .eq("class_id", selectedClass)
      .eq("is_active", true)
      .single()

    if (data) {
      setActiveSession(data)
      fetchAttendanceRecords(data.id)
    } else {
      setActiveSession(null)
      setAttendanceRecords([])
    }
  }

  const fetchAttendanceRecords = async (sessionId: string) => {
    const { data } = await supabase.from("attendance").select("*").eq("session_id", sessionId)

    if (data) setAttendanceRecords(data)
  }

  const startSession = async () => {
    const { data, error } = await supabase
      .from("attendance_sessions")
      .insert({
        class_id: selectedClass,
        teacher_id: user?.id,
        date: new Date().toISOString().split("T")[0],
        is_active: true,
      })
      .select()
      .single()

    if (data) {
      setActiveSession(data)

      // Create absent records for all students
      const absentRecords = students.map((student) => ({
        user_id: student.id,
        class_id: selectedClass,
        session_id: data.id,
        date: new Date().toISOString().split("T")[0],
        status: "absent" as AttendanceStatus,
        marked_by: "teacher" as const,
      }))

      await supabase.from("attendance").insert(absentRecords)
      fetchAttendanceRecords(data.id)
    }
  }

  const stopSession = async () => {
    if (!activeSession) return

    await supabase
      .from("attendance_sessions")
      .update({
        is_active: false,
        end_time: new Date().toISOString(),
      })
      .eq("id", activeSession.id)

    setActiveSession(null)
    setAttendanceRecords([])
  }

  const markAttendance = async (studentId: string, status: AttendanceStatus) => {
    if (!activeSession) return

    const existingRecord = attendanceRecords.find((r) => r.user_id === studentId)

    if (existingRecord) {
      await supabase
        .from("attendance")
        .update({
          status,
          check_in_time: status === "present" ? new Date().toISOString() : null,
          marked_by: "teacher",
        })
        .eq("id", existingRecord.id)
    }

    fetchAttendanceRecords(activeSession.id)
  }

  const handleFaceVerify = async (descriptor: Float32Array): Promise<boolean> => {
    // Get all face embeddings for students in this class
    const studentIds = students.map((s) => s.id)
    const { data: embeddings } = await supabase
      .from("face_embeddings")
      .select("user_id, embedding")
      .in("user_id", studentIds)

    if (!embeddings || embeddings.length === 0) return false

    const THRESHOLD = 0.6

    for (const record of embeddings) {
      const distance = compareFaceDescriptors(descriptor, record.embedding)

      if (distance < THRESHOLD) {
        // Match found - mark attendance
        await markAttendance(record.user_id, "present")
        return true
      }
    }

    return false
  }

  const getStudentStatus = (studentId: string): AttendanceStatus | null => {
    const record = attendanceRecords.find((r) => r.user_id === studentId)
    return record?.status || null
  }

  const getStatusBadge = (status: AttendanceStatus | null) => {
    switch (status) {
      case "present":
        return <Badge className="bg-green-500">Present</Badge>
      case "late":
        return <Badge className="bg-yellow-500">Late</Badge>
      case "absent":
        return <Badge variant="destructive">Absent</Badge>
      default:
        return <Badge variant="outline">Not Marked</Badge>
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Take Attendance</h1>
          <p className="text-muted-foreground">Mark attendance for your class</p>
        </div>
        <Select value={selectedClass} onValueChange={setSelectedClass}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Select class" />
          </SelectTrigger>
          <SelectContent>
            {classes.map((cls) => (
              <SelectItem key={cls.id} value={cls.id}>
                {cls.class_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Session Control */}
      <Card>
        <CardContent className="flex items-center justify-between py-4">
          <div className="flex items-center gap-4">
            {activeSession ? (
              <>
                <div className="h-3 w-3 rounded-full bg-green-500 animate-pulse" />
                <div>
                  <p className="font-medium">Session Active</p>
                  <p className="text-sm text-muted-foreground">
                    Started at {new Date(activeSession.start_time).toLocaleTimeString()}
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="h-3 w-3 rounded-full bg-gray-300" />
                <p className="text-muted-foreground">No active session</p>
              </>
            )}
          </div>
          <div className="flex gap-2">
            {activeSession ? (
              <>
                <Button variant="outline" onClick={() => setShowFaceCamera(!showFaceCamera)}>
                  <Camera className="mr-2 h-4 w-4" />
                  {showFaceCamera ? "Hide Camera" : "Face Recognition"}
                </Button>
                <Button variant="destructive" onClick={stopSession}>
                  <StopCircle className="mr-2 h-4 w-4" />
                  Stop Session
                </Button>
              </>
            ) : (
              <Button onClick={startSession}>
                <PlayCircle className="mr-2 h-4 w-4" />
                Start Session
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Face Recognition Camera */}
      {showFaceCamera && activeSession && (
        <div className="flex justify-center">
          <FaceCamera mode="verify" onVerify={handleFaceVerify} />
        </div>
      )}

      {/* Attendance Tabs */}
      <Tabs defaultValue="manual">
        <TabsList>
          <TabsTrigger value="manual">Manual Marking</TabsTrigger>
          <TabsTrigger value="summary">Summary</TabsTrigger>
        </TabsList>

        <TabsContent value="manual">
          <Card>
            <CardHeader>
              <CardTitle>Student List</CardTitle>
              <CardDescription>Click on the status buttons to mark attendance</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Face Registered</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {students.map((student) => (
                    <TableRow key={student.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{student.name}</p>
                          <p className="text-sm text-muted-foreground">{student.email}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={student.face_registered ? "default" : "outline"}>
                          {student.face_registered ? "Yes" : "No"}
                        </Badge>
                      </TableCell>
                      <TableCell>{getStatusBadge(getStudentStatus(student.id))}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant={getStudentStatus(student.id) === "present" ? "default" : "outline"}
                            onClick={() => markAttendance(student.id, "present")}
                            disabled={!activeSession}
                          >
                            <UserCheck className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant={getStudentStatus(student.id) === "late" ? "default" : "outline"}
                            onClick={() => markAttendance(student.id, "late")}
                            disabled={!activeSession}
                          >
                            <Clock className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant={getStudentStatus(student.id) === "absent" ? "destructive" : "outline"}
                            onClick={() => markAttendance(student.id, "absent")}
                            disabled={!activeSession}
                          >
                            <UserX className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {students.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                        No students in this class
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="summary">
          <Card>
            <CardHeader>
              <CardTitle>Attendance Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="p-4 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200">
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-5 w-5 text-green-600" />
                    <span className="font-medium">Present</span>
                  </div>
                  <p className="text-3xl font-bold mt-2">
                    {attendanceRecords.filter((r) => r.status === "present").length}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200">
                  <div className="flex items-center gap-2">
                    <Clock className="h-5 w-5 text-yellow-600" />
                    <span className="font-medium">Late</span>
                  </div>
                  <p className="text-3xl font-bold mt-2">
                    {attendanceRecords.filter((r) => r.status === "late").length}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-red-50 dark:bg-red-950/20 border border-red-200">
                  <div className="flex items-center gap-2">
                    <UserX className="h-5 w-5 text-red-600" />
                    <span className="font-medium">Absent</span>
                  </div>
                  <p className="text-3xl font-bold mt-2">
                    {attendanceRecords.filter((r) => r.status === "absent").length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
