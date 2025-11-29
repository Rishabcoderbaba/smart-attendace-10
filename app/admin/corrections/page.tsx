"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { CheckCircle2, XCircle, Eye, Loader2, FileText, ExternalLink } from "lucide-react"
import type { CorrectionRequest, User, CorrectionStatus } from "@/lib/types/database"
import { useAuthStore } from "@/lib/store/auth-store"

export default function CorrectionsPage() {
  const [corrections, setCorrections] = useState<(CorrectionRequest & { user: User })[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<string>("pending")
  const [selectedCorrection, setSelectedCorrection] = useState<CorrectionRequest | null>(null)
  const [reviewNote, setReviewNote] = useState("")
  const { user } = useAuthStore()
  const supabase = createClient()

  useEffect(() => {
    fetchCorrections()
  }, [statusFilter])

  const fetchCorrections = async () => {
    setIsLoading(true)

    let query = supabase
      .from("correction_requests")
      .select("*, user:users(*)")
      .order("created_at", { ascending: false })

    if (statusFilter !== "all") {
      query = query.eq("status", statusFilter)
    }

    const { data } = await query
    if (data) setCorrections(data as (CorrectionRequest & { user: User })[])
    setIsLoading(false)
  }

  const handleReview = async (correctionId: string, newStatus: CorrectionStatus) => {
    const { error } = await supabase
      .from("correction_requests")
      .update({
        status: newStatus,
        reviewed_by: user?.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", correctionId)

    if (!error) {
      // If approved, update the attendance record
      if (newStatus === "approved" && selectedCorrection) {
        await supabase
          .from("attendance")
          .update({ status: selectedCorrection.new_status_requested })
          .eq("id", selectedCorrection.attendance_id)

        // Create notification for user
        await supabase.from("notifications").insert({
          user_id: selectedCorrection.user_id,
          title: "Correction Approved",
          message: `Your attendance correction request for ${selectedCorrection.date} has been approved.`,
          type: "correction_approved",
        })
      } else if (newStatus === "rejected" && selectedCorrection) {
        await supabase.from("notifications").insert({
          user_id: selectedCorrection.user_id,
          title: "Correction Rejected",
          message: `Your attendance correction request for ${selectedCorrection.date} has been rejected.`,
          type: "correction_rejected",
        })
      }

      setSelectedCorrection(null)
      setReviewNote("")
      fetchCorrections()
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

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case "present":
        return "bg-green-500"
      case "absent":
        return "bg-red-500"
      case "late":
        return "bg-yellow-500"
      default:
        return "bg-gray-500"
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Correction Requests</h1>
          <p className="text-muted-foreground">Review and manage attendance correction requests</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>All Requests</CardTitle>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Current Status</TableHead>
                  <TableHead>Requested Status</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead className="w-24">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {corrections.map((correction) => (
                  <TableRow key={correction.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{correction.user?.name}</p>
                        <p className="text-sm text-muted-foreground">{correction.user?.email}</p>
                      </div>
                    </TableCell>
                    <TableCell>{new Date(correction.date).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Badge className={getStatusBadgeColor(correction.old_status)}>{correction.old_status}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusBadgeColor(correction.new_status_requested)}>
                        {correction.new_status_requested}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-xs truncate">{correction.reason}</TableCell>
                    <TableCell>{getStatusBadge(correction.status)}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(correction.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="icon" onClick={() => setSelectedCorrection(correction)}>
                          <Eye className="h-4 w-4" />
                        </Button>
                        {correction.status === "pending" && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-green-600"
                              onClick={() => {
                                setSelectedCorrection(correction)
                                handleReview(correction.id, "approved")
                              }}
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-red-600"
                              onClick={() => {
                                setSelectedCorrection(correction)
                                handleReview(correction.id, "rejected")
                              }}
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {corrections.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      No correction requests found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* View Details Dialog */}
      <Dialog open={!!selectedCorrection} onOpenChange={() => setSelectedCorrection(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Correction Request Details</DialogTitle>
            <DialogDescription>Review the correction request and take action</DialogDescription>
          </DialogHeader>

          {selectedCorrection && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Student</Label>
                  <p className="font-medium">{(selectedCorrection as any).user?.name}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Date</Label>
                  <p className="font-medium">{new Date(selectedCorrection.date).toLocaleDateString()}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Current Status</Label>
                  <Badge className={getStatusBadgeColor(selectedCorrection.old_status)}>
                    {selectedCorrection.old_status}
                  </Badge>
                </div>
                <div>
                  <Label className="text-muted-foreground">Requested Status</Label>
                  <Badge className={getStatusBadgeColor(selectedCorrection.new_status_requested)}>
                    {selectedCorrection.new_status_requested}
                  </Badge>
                </div>
              </div>

              <div>
                <Label className="text-muted-foreground">Reason</Label>
                <p className="mt-1 p-3 bg-muted rounded-lg">{selectedCorrection.reason}</p>
              </div>

              {selectedCorrection.proof_file_url && (
                <div>
                  <Label className="text-muted-foreground">Proof Document</Label>
                  <Button variant="outline" className="mt-1 w-full bg-transparent" asChild>
                    <a href={selectedCorrection.proof_file_url} target="_blank" rel="noopener noreferrer">
                      <FileText className="mr-2 h-4 w-4" />
                      View Document
                      <ExternalLink className="ml-2 h-4 w-4" />
                    </a>
                  </Button>
                </div>
              )}

              {selectedCorrection.status === "pending" && (
                <div>
                  <Label htmlFor="note">Review Note (Optional)</Label>
                  <Textarea
                    id="note"
                    placeholder="Add a note for the student..."
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    className="mt-1"
                  />
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            {selectedCorrection?.status === "pending" ? (
              <>
                <Button variant="outline" onClick={() => setSelectedCorrection(null)}>
                  Cancel
                </Button>
                <Button variant="destructive" onClick={() => handleReview(selectedCorrection.id, "rejected")}>
                  <XCircle className="mr-2 h-4 w-4" />
                  Reject
                </Button>
                <Button onClick={() => handleReview(selectedCorrection.id, "approved")}>
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Approve
                </Button>
              </>
            ) : (
              <Button variant="outline" onClick={() => setSelectedCorrection(null)}>
                Close
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
