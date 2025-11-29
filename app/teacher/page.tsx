"use client"

import { useEffect, useState } from "react"
import { StatsCard } from "@/components/dashboard/stats-card"
import { AttendanceChart } from "@/components/dashboard/attendance-chart"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Users, ClipboardCheck, ArrowRight, PlayCircle, GraduationCap } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/lib/store/auth-store"
import Link from "next/link"
import type { Class, AttendanceSession } from "@/lib/types/database"

export default function TeacherDashboard() {
  const [classes, setClasses] = useState<Class[]>([])
  const [activeSessions, setActiveSessions] = useState<AttendanceSession[]>([])
  const [stats, setStats] = useState({
    totalStudents: 0,
    todayAttendance: 0,
    avgAttendance: 0,
  })
  const { user } = useAuthStore()
  const supabase = createClient()

  useEffect(() => {
    if (user) {
      fetchData()
    }
  }, [user])

  const fetchData = async () => {
    // Fetch teacher's classes
    const { data: classesData } = await supabase.from("classes").select("*").eq("teacher_id", user?.id)

    if (classesData) {
      setClasses(classesData)

      // Get total students in teacher's classes
      let totalStudents = 0
      for (const cls of classesData) {
        const { count } = await supabase.from("users").select("id", { count: "exact" }).eq("class_id", cls.id)
        totalStudents += count || 0
      }

      setStats((prev) => ({ ...prev, totalStudents }))
    }

    // Fetch active sessions
    const { data: sessionsData } = await supabase
      .from("attendance_sessions")
      .select("*")
      .eq("teacher_id", user?.id)
      .eq("is_active", true)

    if (sessionsData) setActiveSessions(sessionsData)

    // Get today's attendance count
    const today = new Date().toISOString().split("T")[0]
    const { count: todayCount } = await supabase
      .from("attendance")
      .select("id", { count: "exact" })
      .eq("date", today)
      .eq("status", "present")

    setStats((prev) => ({ ...prev, todayAttendance: todayCount || 0 }))
  }

  const chartData = [
    { name: "Mon", present: 42, absent: 3, late: 2 },
    { name: "Tue", present: 45, absent: 1, late: 1 },
    { name: "Wed", present: 40, absent: 5, late: 2 },
    { name: "Thu", present: 44, absent: 2, late: 1 },
    { name: "Fri", present: 38, absent: 6, late: 3 },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Teacher Dashboard</h1>
          <p className="text-muted-foreground">Welcome back, {user?.name}!</p>
        </div>
        <Button asChild>
          <Link href="/teacher/attendance">
            <PlayCircle className="mr-2 h-4 w-4" />
            Start Attendance
          </Link>
        </Button>
      </div>

      {/* Active Sessions Alert */}
      {activeSessions.length > 0 && (
        <Card className="border-green-500 bg-green-50 dark:bg-green-950/20">
          <CardContent className="flex items-center justify-between py-4">
            <div className="flex items-center gap-3">
              <div className="h-3 w-3 rounded-full bg-green-500 animate-pulse" />
              <span className="font-medium">{activeSessions.length} active attendance session(s)</span>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href="/teacher/attendance">
                Manage Sessions
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-3">
        <StatsCard
          title="Total Students"
          value={stats.totalStudents}
          icon={Users}
          description="Across all your classes"
        />
        <StatsCard
          title="Today's Attendance"
          value={stats.todayAttendance}
          icon={ClipboardCheck}
          description="Students marked present"
        />
        <StatsCard
          title="Your Classes"
          value={classes.length}
          icon={GraduationCap}
          description="Classes assigned to you"
        />
      </div>

      {/* Chart and Classes */}
      <div className="grid gap-6 lg:grid-cols-2">
        <AttendanceChart
          data={chartData}
          title="This Week's Attendance"
          description="Attendance across all your classes"
        />

        <Card>
          <CardHeader>
            <CardTitle>Your Classes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {classes.length > 0 ? (
                classes.map((cls) => (
                  <div key={cls.id} className="flex items-center justify-between p-4 rounded-lg border">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <GraduationCap className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{cls.class_name}</p>
                        <p className="text-sm text-muted-foreground">
                          {activeSessions.find((s) => s.class_id === cls.id) ? (
                            <Badge variant="default" className="bg-green-500">
                              Session Active
                            </Badge>
                          ) : (
                            "No active session"
                          )}
                        </p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/teacher/attendance?class=${cls.id}`}>Take Attendance</Link>
                    </Button>
                  </div>
                ))
              ) : (
                <p className="text-center text-muted-foreground py-8">No classes assigned yet</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
