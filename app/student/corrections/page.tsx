"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/lib/store/auth-store"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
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
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Plus, Loader2 } from "lucide-react"
import type { CorrectionRequest, Attendance, AttendanceStatus, CorrectionStatus } from "@/lib/types/database"

export default function StudentCorrectionsPage() {
  const [corrections, setCorrections] = useState<CorrectionRequest[]>([])
  const [attendanceRecords, setAttendanceRecords] = useState<Attendance[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [formData, setFormData] = useState({
    attendance_id: "",
    new_status: "" as AttendanceStatus,
    reason: "",
    proof_file: null as File | null,
  })
  const { user } = useAuthStore()
  const supabase = createClient()

  useEffect(() => {
    if (user) {
      fetchData()
    }
  }, [user])

  const fetchData = async () => {
    setIsLoading(true)

    const [correctionsRes, attendanceRes] = await Promise.all([
      supabase
        .from("correction_requests")
        .select("*")
        .eq("user_id", user?.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("attendance")
        .select("*, attendance_sessions(*, classes(class_name))")
        .eq("user_id", user?.id)
        .in("status", ["absent", "late"])
        .order("date", { ascending: false }),
    ])

    if (correctionsRes.data) setCorrections(correctionsRes.data)
    if (attendanceRes.data) setAttendanceRecords(attendanceRes.data)
    setIsLoading(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError("")

    try {
      const selectedAttendance = attendanceRecords.find((a) => a.id === formData.attendance_id)
      if (!selectedAttendance) throw new Error("Please select an attendance record")

      let proofUrl = null

      // Upload proof file if provided
      if (formData.proof_file) {
        const fileExt = formData.proof_file.name.split(".").pop()
        const fileName = `${user?.id}/${Date.now()}.${fileExt}`

        const { error: uploadError } = await supabase.storage
          .from("proof-documents")
          .upload(fileName, formData.proof_file)

        if (uploadError) throw uploadError

        const { data: urlData } = supabase.storage.from("proof-documents").getPublicUrl(fileName)

        proofUrl = urlData.publicUrl
      }

      // Create correction request
      const { error: insertError } = await supabase.from("correction_requests").insert({
        user_id: user?.id,
        attendance_id: formData.attendance_id,
        date: selectedAttendance.date,
        old_status: selectedAttendance.status,
        new_status_requested: formData.new_status,
        reason: formData.reason,
        proof_file_url: proofUrl,
      })

      if (insertError) throw insertError

      setIsDialogOpen(false)
      setFormData({
        attendance_id: "",
        new_status: "" as AttendanceStatus,
        reason: "",
        proof_file: null,
      })
      fetchData()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit correction")
    } finally {
      setIsSubmitting(false)
    }
  }

  const getStatusBadge = (status: CorrectionStatus) => {
    switch (status) {
      case "pending":
        return <Badge variant="secondary">Pending</Badge>
      case "approved":
        return <Badge className="bg-green-500">Approved</Badge>
      case "rejected":
        return <Badge variant="destructive">Rejected</Badge>
    }
  }

  const getAttendanceStatusBadge = (status: AttendanceStatus) => {
    switch (status) {
      case "present":
        return <Badge className="bg-green-500">Present</Badge>
      case "late":
        return <Badge className="bg-yellow-500">Late</Badge>
      case "absent":
        return <Badge variant="destructive">Absent</Badge>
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
          <h1 className="text-3xl font-bold">Correction Requests</h1>
          <p className="text-muted-foreground">Request corrections for your attendance records</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New Request
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Request Attendance Correction</DialogTitle>
              <DialogDescription>Submit a request to correct your attendance record</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label>Select Attendance Record</Label>
                <Select
                  value={formData.attendance_id}
                  onValueChange={(value) => setFormData({ ...formData, attendance_id: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a record" />
                  </SelectTrigger>
                  <SelectContent>
                    {attendanceRecords.map((record) => (
                      <SelectItem key={record.id} value={record.id}>
                        {new Date(record.date).toLocaleDateString()} -{" "}
                        {(record as any).attendance_sessions?.classes?.class_name} ({record.status})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Requested Status</Label>
                <Select
                  value={formData.new_status}
                  onValueChange={(value: AttendanceStatus) => setFormData({ ...formData, new_status: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="present">Present</SelectItem>
                    <SelectItem value="late">Late</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="reason">Reason</Label>
                <Textarea
                  id="reason"
                  placeholder="Explain why you need this correction..."
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="proof">Proof Document (Optional)</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="proof"
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => setFormData({ ...formData, proof_file: e.target.files?.[0] || null })}
                    className="flex-1"
                  />
                </div>
                <p className="text-xs text-muted-foreground">Upload medical certificate, travel documents, etc.</p>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    "Submit Request"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your Requests</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Original Status</TableHead>
                <TableHead>Requested Status</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Submitted</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {corrections.map((correction) => (
                <TableRow key={correction.id}>
                  <TableCell>{new Date(correction.date).toLocaleDateString()}</TableCell>
                  <TableCell>{getAttendanceStatusBadge(correction.old_status)}</TableCell>
                  <TableCell>{getAttendanceStatusBadge(correction.new_status_requested)}</TableCell>
                  <TableCell className="max-w-xs truncate">{correction.reason}</TableCell>
                  <TableCell>{getStatusBadge(correction.status)}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(correction.created_at).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))}
              {corrections.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No correction requests yet
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
