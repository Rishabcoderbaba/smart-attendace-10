"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface HeatmapData {
  week: number
  day: number
  value: number // 0-100 percentage
}

interface AttendanceHeatmapProps {
  data: HeatmapData[]
  title?: string
}

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

export function AttendanceHeatmap({ data, title = "Attendance Heatmap" }: AttendanceHeatmapProps) {
  const weeks = Array.from(new Set(data.map((d) => d.week))).sort((a, b) => a - b)

  const getColor = (value: number) => {
    if (value >= 90) return "bg-green-500"
    if (value >= 75) return "bg-green-400"
    if (value >= 60) return "bg-yellow-400"
    if (value >= 40) return "bg-orange-400"
    if (value > 0) return "bg-red-400"
    return "bg-muted"
  }

  const getValue = (week: number, day: number) => {
    const cell = data.find((d) => d.week === week && d.day === day)
    return cell?.value ?? 0
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>Daily attendance percentages over time</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="flex gap-1">
            <div className="w-10" />
            {weeks.map((week) => (
              <div key={week} className="flex-1 text-center text-xs text-muted-foreground">
                W{week}
              </div>
            ))}
          </div>

          {days.map((day, dayIndex) => (
            <div key={day} className="flex gap-1 items-center">
              <div className="w-10 text-xs text-muted-foreground">{day}</div>
              {weeks.map((week) => {
                const value = getValue(week, dayIndex)
                return (
                  <div
                    key={`${week}-${dayIndex}`}
                    className={cn(
                      "flex-1 h-8 rounded-sm transition-colors cursor-pointer hover:ring-2 hover:ring-primary",
                      getColor(value),
                    )}
                    title={`Week ${week}, ${day}: ${value}%`}
                  />
                )
              })}
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end gap-2 mt-4 text-xs text-muted-foreground">
          <span>Less</span>
          <div className="flex gap-1">
            <div className="w-4 h-4 rounded-sm bg-muted" />
            <div className="w-4 h-4 rounded-sm bg-red-400" />
            <div className="w-4 h-4 rounded-sm bg-orange-400" />
            <div className="w-4 h-4 rounded-sm bg-yellow-400" />
            <div className="w-4 h-4 rounded-sm bg-green-400" />
            <div className="w-4 h-4 rounded-sm bg-green-500" />
          </div>
          <span>More</span>
        </div>
      </CardContent>
    </Card>
  )
}
