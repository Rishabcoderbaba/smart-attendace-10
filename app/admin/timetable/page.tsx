"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Plus, Loader2, Clock, Trash2 } from "lucide-react"
import type { Timetable, Class, Subject } from "@/lib/types/database"

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

export default function TimetablePage() {
  const [timetables, setTimetables] = useState<Timetable[]>([])
  const [classes, setClasses] = useState<Class[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [selectedClass, setSelectedClass] = useState<string>("")
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [formData, setFormData] = useState({
    subject_id: "",
    day_of_week: "0",
    start_time: "09:00",
    end_time: "10:00",
  })
  const supabase = createClient()

  useEffect(() => {
    fetchInitialData()
  }, [])

  useEffect(() => {
    if (selectedClass) {
      fetchTimetable()
    }
  }, [selectedClass])

  const fetchInitialData = async () => {
    setIsLoading(true)
    const [classesRes, subjectsRes] = await Promise.all([
      supabase.from("classes").select("*"),
      supabase.from("subjects").select("*"),
    ])

    if (classesRes.data) {
      setClasses(classesRes.data)
      if (classesRes.data.length > 0) {
        setSelectedClass(classesRes.data[0].id)
      }
    }
    if (subjectsRes.data) setSubjects(subjectsRes.data)
    setIsLoading(false)
  }

  const fetchTimetable = async () => {
    const { data } = await supabase
      .from("timetables")
      .select("*")
      .eq("class_id", selectedClass)
      .order("day_of_week")
      .order("start_time")

    if (data) setTimetables(data)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    await supabase.from("timetables").insert({
      class_id: selectedClass,
      subject_id: formData.subject_id,
      day_of_week: Number.parseInt(formData.day_of_week),
      start_time: formData.start_time,
      end_time: formData.end_time,
    })

    setIsDialogOpen(false)
    setFormData({ subject_id: "", day_of_week: "0", start_time: "09:00", end_time: "10:00" })
    fetchTimetable()
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this schedule?")) return
    await supabase.from("timetables").delete().eq("id", id)
    fetchTimetable()
  }

  const getScheduleForDay = (dayIndex: number) => {
    return timetables.filter((t) => t.day_of_week === dayIndex)
  }

  const filteredSubjects = subjects.filter((s) => s.class_id === selectedClass || !s.class_id)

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
          <h1 className="text-3xl font-bold">Timetable Management</h1>
          <p className="text-muted-foreground">Manage class schedules</p>
        </div>
        <div className="flex gap-2">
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
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Schedule
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Schedule</DialogTitle>
                <DialogDescription>
                  Add a new schedule entry for {classes.find((c) => c.id === selectedClass)?.class_name}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Subject</Label>
                  <Select
                    value={formData.subject_id}
                    onValueChange={(value) => setFormData({ ...formData, subject_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select subject" />
                    </SelectTrigger>
                    <SelectContent>
                      {filteredSubjects.map((subject) => (
                        <SelectItem key={subject.id} value={subject.id}>
                          {subject.subject_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Day</Label>
                  <Select
                    value={formData.day_of_week}
                    onValueChange={(value) => setFormData({ ...formData, day_of_week: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DAYS.map((day, index) => (
                        <SelectItem key={index} value={index.toString()}>
                          {day}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Start Time</Label>
                    <Input
                      type="time"
                      value={formData.start_time}
                      onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>End Time</Label>
                    <Input
                      type="time"
                      value={formData.end_time}
                      onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Add Schedule</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid gap-4">
        {DAYS.slice(0, 6).map((day, dayIndex) => {
          const schedules = getScheduleForDay(dayIndex)
          return (
            <Card key={day}>
              <CardHeader className="py-3">
                <CardTitle className="text-lg">{day}</CardTitle>
              </CardHeader>
              <CardContent>
                {schedules.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {schedules.map((schedule) => {
                      const subject = subjects.find((s) => s.id === schedule.subject_id)
                      return (
                        <div key={schedule.id} className="flex items-center gap-2 p-3 rounded-lg border bg-card">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <p className="font-medium">{subject?.subject_name || "Unknown"}</p>
                            <p className="text-sm text-muted-foreground">
                              {schedule.start_time} - {schedule.end_time}
                            </p>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-red-500"
                            onClick={() => handleDelete(schedule.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm">No classes scheduled</p>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
