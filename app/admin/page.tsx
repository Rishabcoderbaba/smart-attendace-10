"use client"

import { useEffect, useState } from "react"
import { StatsCard } from "@/components/dashboard/stats-card"
import { AttendanceChart } from "@/components/dashboard/attendance-chart"
import { AttendanceHeatmap } from "@/components/dashboard/attendance-heatmap"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Users, GraduationCap, ClipboardCheck, AlertTriangle, ArrowRight, Clock } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import Link from "next/link"

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalClasses: 0,
    todayAttendance: 0,
    pendingCorrections: 0,
  })
  const supabase = createClient()

  useEffect(() => {
    const fetchStats = async () => {
      const [users, classes, attendance, corrections] = await Promise.all([
        supabase.from("users").select("id", { count: "exact" }),
        supabase.from("classes").select("id", { count: "exact" }),
        supabase.from("attendance").select("id", { count: "exact" }).eq("date", new Date().toISOString().split("T")[0]),
        supabase.from("correction_requests").select("id", { count: "exact" }).eq("status", "pending"),
      ])

      setStats({
        totalUsers: users.count || 0,
        totalClasses: classes.count || 0,
        todayAttendance: attendance.count || 0,
        pendingCorrections: corrections.count || 0,
      })
    }

    fetchStats()
  }, [supabase])

  // Sample data for charts
  const chartData = [
    { name: "Mon", present: 85, absent: 10, late: 5 },
    { name: "Tue", present: 88, absent: 8, late: 4 },
    { name: "Wed", present: 82, absent: 12, late: 6 },
    { name: "Thu", present: 90, absent: 7, late: 3 },
    { name: "Fri", present: 78, absent: 15, late: 7 },
  ]

  const heatmapData = Array.from({ length: 35 }, (_, i) => ({
    week: Math.floor(i / 7) + 1,
    day: i % 7,
    value: Math.floor(Math.random() * 40) + 60,
  }))

  const recentActivity = [
    { action: "New user registered", user: "John Doe", time: "5 min ago", type: "user" },
    { action: "Attendance marked", user: "Class 10A", time: "12 min ago", type: "attendance" },
    { action: "Correction requested", user: "Jane Smith", time: "1 hour ago", type: "correction" },
    { action: "New class created", user: "Admin", time: "2 hours ago", type: "class" },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground">Welcome back! Here's an overview of your system.</p>
        </div>
        <Button asChild>
          <Link href="/admin/users">
            Manage Users
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard title="Total Users" value={stats.totalUsers} icon={Users} trend={{ value: 12, isPositive: true }} />
        <StatsCard title="Total Classes" value={stats.totalClasses} icon={GraduationCap} description="Active classes" />
        <StatsCard
          title="Today's Attendance"
          value={`${stats.todayAttendance}`}
          icon={ClipboardCheck}
          description="Records marked today"
        />
        <StatsCard
          title="Pending Corrections"
          value={stats.pendingCorrections}
          icon={AlertTriangle}
          className={stats.pendingCorrections > 0 ? "border-orange-500" : ""}
        />
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <AttendanceChart
          data={chartData}
          title="Weekly Attendance"
          description="Attendance distribution for this week"
        />
        <AttendanceHeatmap data={heatmapData} title="Monthly Attendance Pattern" />
      </div>

      {/* Recent Activity & Quick Actions */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivity.map((activity, index) => (
                <div key={index} className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Clock className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{activity.action}</p>
                    <p className="text-xs text-muted-foreground">{activity.user}</p>
                  </div>
                  <Badge variant="secondary">{activity.time}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Button variant="outline" className="h-auto py-4 flex flex-col gap-2 bg-transparent" asChild>
              <Link href="/admin/users">
                <Users className="h-6 w-6" />
                <span>Add New User</span>
              </Link>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex flex-col gap-2 bg-transparent" asChild>
              <Link href="/admin/classes">
                <GraduationCap className="h-6 w-6" />
                <span>Create Class</span>
              </Link>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex flex-col gap-2 bg-transparent" asChild>
              <Link href="/admin/corrections">
                <AlertTriangle className="h-6 w-6" />
                <span>Review Corrections</span>
              </Link>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex flex-col gap-2 bg-transparent" asChild>
              <Link href="/admin/analytics">
                <ClipboardCheck className="h-6 w-6" />
                <span>View Reports</span>
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
