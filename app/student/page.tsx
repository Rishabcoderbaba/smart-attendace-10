"use client"

import { useEffect, useState } from "react"
import { AttendanceChart } from "@/components/dashboard/attendance-chart"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Calendar, ArrowRight, ScanFace, AlertTriangle, CheckCircle2, Fingerprint } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/lib/store/auth-store"
import Link from "next/link"

export default function StudentDashboard() {
  const [stats, setStats] = useState({
    totalClasses: 0,
    presentCount: 0,
    absentCount: 0,
    lateCount: 0,
    attendancePercentage: 0,
  })
  const [recentAttendance, setRecentAttendance] = useState<any[]>([])
  const { user } = useAuthStore()
  const supabase = createClient()

  useEffect(() => {
    if (user) {
      fetchStats()
      fetchRecentAttendance()
    }
  }, [user])

  const fetchStats = async () => {
    const { data: attendance } = await supabase.from("attendance").select("status").eq("user_id", user?.id)

    if (attendance) {
      const present = attendance.filter((a) => a.status === "present").length
      const absent = attendance.filter((a) => a.status === "absent").length
      const late = attendance.filter((a) => a.status === "late").length
      const total = attendance.length

      setStats({
        totalClasses: total,
        presentCount: present,
        absentCount: absent,
        lateCount: late,
        attendancePercentage: total > 0 ? Math.round(((present + late) / total) * 100) : 0,
      })
    }
  }

  const fetchRecentAttendance = async () => {
    const { data } = await supabase
      .from("attendance")
      .select("*, attendance_sessions(*, classes(class_name))")
      .eq("user_id", user?.id)
      .order("date", { ascending: false })
      .limit(5)

    if (data) setRecentAttendance(data)
  }

  const chartData = [
    { name: "Week 1", present: 4, absent: 1, late: 0 },
    { name: "Week 2", present: 5, absent: 0, late: 0 },
    { name: "Week 3", present: 3, absent: 1, late: 1 },
    { name: "Week 4", present: 5, absent: 0, late: 0 },
  ]

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "present":
        return <Badge className="bg-green-500">Present</Badge>
      case "late":
        return <Badge className="bg-yellow-500">Late</Badge>
      case "absent":
        return <Badge variant="destructive">Absent</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Student Dashboard</h1>
          <p className="text-muted-foreground">Welcome back, {user?.name}!</p>
        </div>
        <Button asChild>
          <Link href="/student/attendance">
            <ScanFace className="mr-2 h-4 w-4" />
            Mark Attendance
          </Link>
        </Button>
      </div>

      {/* Registration Status */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className={user?.face_registered ? "border-green-500" : "border-orange-500"}>
          <CardContent className="flex items-center justify-between py-4">
            <div className="flex items-center gap-3">
              <ScanFace className={`h-8 w-8 ${user?.face_registered ? "text-green-500" : "text-orange-500"}`} />
              <div>
                <p className="font-medium">Face Recognition</p>
                <p className="text-sm text-muted-foreground">
                  {user?.face_registered ? "Registered" : "Not registered"}
                </p>
              </div>
            </div>
            {!user?.face_registered && (
              <Button size="sm" asChild>
                <Link href="/student/face-register">Register Now</Link>
              </Button>
            )}
            {user?.face_registered && <CheckCircle2 className="h-6 w-6 text-green-500" />}
          </CardContent>
        </Card>

        <Card className={user?.fingerprint_registered ? "border-green-500" : "border-orange-500"}>
          <CardContent className="flex items-center justify-between py-4">
            <div className="flex items-center gap-3">
              <Fingerprint
                className={`h-8 w-8 ${user?.fingerprint_registered ? "text-green-500" : "text-orange-500"}`}
              />
              <div>
                <p className="font-medium">Fingerprint</p>
                <p className="text-sm text-muted-foreground">
                  {user?.fingerprint_registered ? "Registered" : "Not registered"}
                </p>
              </div>
            </div>
            {!user?.fingerprint_registered && (
              <Button size="sm" asChild>
                <Link href="/student/fingerprint">Register Now</Link>
              </Button>
            )}
            {user?.fingerprint_registered && <CheckCircle2 className="h-6 w-6 text-green-500" />}
          </CardContent>
        </Card>
      </div>

      {/* Attendance Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Attendance Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold">{stats.attendancePercentage}%</span>
              {stats.attendancePercentage < 75 && (
                <Badge variant="destructive" className="gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  Low Attendance
                </Badge>
              )}
            </div>
            <Progress value={stats.attendancePercentage} className="h-3" />
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-green-600">{stats.presentCount}</p>
                <p className="text-sm text-muted-foreground">Present</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-yellow-600">{stats.lateCount}</p>
                <p className="text-sm text-muted-foreground">Late</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-red-600">{stats.absentCount}</p>
                <p className="text-sm text-muted-foreground">Absent</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Chart and Recent */}
      <div className="grid gap-6 lg:grid-cols-2">
        <AttendanceChart
          data={chartData}
          title="Monthly Attendance"
          description="Your attendance over the past month"
        />

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Attendance</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/student/history">
                View All
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentAttendance.length > 0 ? (
                recentAttendance.map((record) => (
                  <div key={record.id} className="flex items-center justify-between p-3 rounded-lg border">
                    <div className="flex items-center gap-3">
                      <Calendar className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="font-medium">{record.attendance_sessions?.classes?.class_name || "Class"}</p>
                        <p className="text-sm text-muted-foreground">{new Date(record.date).toLocaleDateString()}</p>
                      </div>
                    </div>
                    {getStatusBadge(record.status)}
                  </div>
                ))
              ) : (
                <p className="text-center text-muted-foreground py-8">No attendance records yet</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
