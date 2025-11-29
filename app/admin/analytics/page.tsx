"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AttendanceChart } from "@/components/dashboard/attendance-chart"
import { AttendanceHeatmap } from "@/components/dashboard/attendance-heatmap"
import { StatsCard } from "@/components/dashboard/stats-card"
import { Download, Users, TrendingUp, TrendingDown, Calendar, Loader2 } from "lucide-react"
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts"
import type { Class } from "@/lib/types/database"

export default function AnalyticsPage() {
  const [classes, setClasses] = useState<Class[]>([])
  const [selectedClass, setSelectedClass] = useState<string>("all")
  const [dateRange, setDateRange] = useState<string>("month")
  const [isLoading, setIsLoading] = useState(true)
  const [stats, setStats] = useState({
    totalRecords: 0,
    presentCount: 0,
    absentCount: 0,
    lateCount: 0,
    avgAttendance: 0,
  })
  const supabase = createClient()

  useEffect(() => {
    fetchData()
  }, [selectedClass, dateRange])

  const fetchData = async () => {
    setIsLoading(true)

    // Fetch classes
    const { data: classesData } = await supabase.from("classes").select("*")
    if (classesData) setClasses(classesData)

    // Calculate date range
    const now = new Date()
    const startDate = new Date()
    if (dateRange === "week") startDate.setDate(now.getDate() - 7)
    else if (dateRange === "month") startDate.setMonth(now.getMonth() - 1)
    else if (dateRange === "quarter") startDate.setMonth(now.getMonth() - 3)
    else if (dateRange === "year") startDate.setFullYear(now.getFullYear() - 1)

    // Fetch attendance stats
    let query = supabase.from("attendance").select("status").gte("date", startDate.toISOString().split("T")[0])

    if (selectedClass !== "all") {
      query = query.eq("class_id", selectedClass)
    }

    const { data: attendance } = await query

    if (attendance) {
      const present = attendance.filter((a) => a.status === "present").length
      const absent = attendance.filter((a) => a.status === "absent").length
      const late = attendance.filter((a) => a.status === "late").length
      const total = attendance.length

      setStats({
        totalRecords: total,
        presentCount: present,
        absentCount: absent,
        lateCount: late,
        avgAttendance: total > 0 ? Math.round(((present + late) / total) * 100) : 0,
      })
    }

    setIsLoading(false)
  }

  const exportToCSV = () => {
    // Generate CSV data
    const csvContent = `Status,Count,Percentage
Present,${stats.presentCount},${Math.round((stats.presentCount / stats.totalRecords) * 100)}%
Late,${stats.lateCount},${Math.round((stats.lateCount / stats.totalRecords) * 100)}%
Absent,${stats.absentCount},${Math.round((stats.absentCount / stats.totalRecords) * 100)}%
Total,${stats.totalRecords},100%`

    const blob = new Blob([csvContent], { type: "text/csv" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `attendance-analytics-${new Date().toISOString().split("T")[0]}.csv`
    a.click()
  }

  const pieData = [
    { name: "Present", value: stats.presentCount, color: "#10b981" },
    { name: "Late", value: stats.lateCount, color: "#f59e0b" },
    { name: "Absent", value: stats.absentCount, color: "#ef4444" },
  ]

  const weeklyData = [
    { name: "Mon", present: 85, absent: 10, late: 5 },
    { name: "Tue", present: 88, absent: 8, late: 4 },
    { name: "Wed", present: 82, absent: 12, late: 6 },
    { name: "Thu", present: 90, absent: 7, late: 3 },
    { name: "Fri", present: 78, absent: 15, late: 7 },
  ]

  const trendData = [
    { week: "W1", attendance: 82 },
    { week: "W2", attendance: 85 },
    { week: "W3", attendance: 78 },
    { week: "W4", attendance: 88 },
    { week: "W5", attendance: 91 },
    { week: "W6", attendance: 87 },
    { week: "W7", attendance: 89 },
    { week: "W8", attendance: 92 },
  ]

  const heatmapData = Array.from({ length: 35 }, (_, i) => ({
    week: Math.floor(i / 7) + 1,
    day: i % 7,
    value: Math.floor(Math.random() * 40) + 60,
  }))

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
          <h1 className="text-3xl font-bold">Analytics</h1>
          <p className="text-muted-foreground">Comprehensive attendance analytics and reports</p>
        </div>
        <div className="flex gap-2">
          <Select value={selectedClass} onValueChange={setSelectedClass}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Select class" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Classes</SelectItem>
              {classes.map((cls) => (
                <SelectItem key={cls.id} value={cls.id}>
                  {cls.class_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Date range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">Last Week</SelectItem>
              <SelectItem value="month">Last Month</SelectItem>
              <SelectItem value="quarter">Last Quarter</SelectItem>
              <SelectItem value="year">Last Year</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={exportToCSV}>
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <StatsCard title="Total Records" value={stats.totalRecords} icon={Calendar} description="In selected period" />
        <StatsCard
          title="Average Attendance"
          value={`${stats.avgAttendance}%`}
          icon={stats.avgAttendance >= 75 ? TrendingUp : TrendingDown}
          trend={{ value: 3, isPositive: true }}
        />
        <StatsCard
          title="Present Rate"
          value={`${stats.totalRecords > 0 ? Math.round((stats.presentCount / stats.totalRecords) * 100) : 0}%`}
          icon={Users}
          description={`${stats.presentCount} records`}
        />
        <StatsCard
          title="Absence Rate"
          value={`${stats.totalRecords > 0 ? Math.round((stats.absentCount / stats.totalRecords) * 100) : 0}%`}
          icon={Users}
          description={`${stats.absentCount} records`}
        />
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Attendance Distribution</CardTitle>
            <CardDescription>Overall attendance breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Attendance Trend</CardTitle>
            <CardDescription>Weekly attendance percentage over time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="week" className="text-xs" />
                  <YAxis domain={[0, 100]} className="text-xs" />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="attendance"
                    stroke="#2563eb"
                    strokeWidth={2}
                    dot={{ fill: "#2563eb" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bar Chart and Heatmap */}
      <div className="grid gap-6 lg:grid-cols-2">
        <AttendanceChart data={weeklyData} title="Daily Breakdown" description="Attendance by day of week" />
        <AttendanceHeatmap data={heatmapData} title="Monthly Heatmap" />
      </div>
    </div>
  )
}
