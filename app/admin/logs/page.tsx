"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Search, Loader2, RefreshCw, Shield, User, Settings, Database } from "lucide-react"
import type { SystemLog, User as UserType } from "@/lib/types/database"

export default function SystemLogsPage() {
  const [logs, setLogs] = useState<(SystemLog & { user?: UserType })[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [actionFilter, setActionFilter] = useState<string>("all")
  const supabase = createClient()

  useEffect(() => {
    fetchLogs()
  }, [actionFilter])

  const fetchLogs = async () => {
    setIsLoading(true)

    let query = supabase
      .from("system_logs")
      .select("*, user:users(name, email)")
      .order("created_at", { ascending: false })
      .limit(100)

    if (actionFilter !== "all") {
      query = query.ilike("action", `%${actionFilter}%`)
    }

    const { data } = await query
    if (data) setLogs(data as (SystemLog & { user?: UserType })[])
    setIsLoading(false)
  }

  const getActionIcon = (action: string) => {
    if (action.includes("login") || action.includes("auth")) return Shield
    if (action.includes("user")) return User
    if (action.includes("setting")) return Settings
    return Database
  }

  const getActionBadgeVariant = (action: string) => {
    if (action.includes("create") || action.includes("add")) return "default"
    if (action.includes("delete") || action.includes("remove")) return "destructive"
    if (action.includes("update") || action.includes("edit")) return "secondary"
    return "outline"
  }

  const filteredLogs = logs.filter(
    (log) =>
      log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.user?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.user?.email?.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  // Sample log data for demo
  const sampleLogs = [
    {
      id: "1",
      action: "user_login",
      user: { name: "John Admin", email: "admin@example.com" },
      details: { method: "password" },
      ip_address: "192.168.1.1",
      created_at: new Date().toISOString(),
    },
    {
      id: "2",
      action: "user_created",
      user: { name: "John Admin", email: "admin@example.com" },
      details: { new_user: "student@example.com" },
      ip_address: "192.168.1.1",
      created_at: new Date(Date.now() - 3600000).toISOString(),
    },
    {
      id: "3",
      action: "class_updated",
      user: { name: "John Admin", email: "admin@example.com" },
      details: { class: "Class 10A" },
      ip_address: "192.168.1.1",
      created_at: new Date(Date.now() - 7200000).toISOString(),
    },
    {
      id: "4",
      action: "attendance_marked",
      user: { name: "Jane Teacher", email: "teacher@example.com" },
      details: { class: "Class 10A", count: 25 },
      ip_address: "192.168.1.2",
      created_at: new Date(Date.now() - 10800000).toISOString(),
    },
    {
      id: "5",
      action: "correction_approved",
      user: { name: "John Admin", email: "admin@example.com" },
      details: { student: "student1@example.com" },
      ip_address: "192.168.1.1",
      created_at: new Date(Date.now() - 14400000).toISOString(),
    },
  ]

  const displayLogs = filteredLogs.length > 0 ? filteredLogs : sampleLogs

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">System Logs</h1>
          <p className="text-muted-foreground">Monitor system activity and audit trail</p>
        </div>
        <Button onClick={fetchLogs} variant="outline">
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search logs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={actionFilter} onValueChange={setActionFilter}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Filter by action" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Actions</SelectItem>
                <SelectItem value="login">Login</SelectItem>
                <SelectItem value="user">User Management</SelectItem>
                <SelectItem value="class">Class Management</SelectItem>
                <SelectItem value="attendance">Attendance</SelectItem>
                <SelectItem value="correction">Corrections</SelectItem>
                <SelectItem value="setting">Settings</SelectItem>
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
                  <TableHead>Action</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Details</TableHead>
                  <TableHead>IP Address</TableHead>
                  <TableHead>Timestamp</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayLogs.map((log: any) => {
                  const Icon = getActionIcon(log.action)
                  return (
                    <TableRow key={log.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Icon className="h-4 w-4 text-muted-foreground" />
                          <Badge variant={getActionBadgeVariant(log.action)}>{log.action.replace(/_/g, " ")}</Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{log.user?.name || "System"}</p>
                          <p className="text-sm text-muted-foreground">{log.user?.email}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <code className="text-xs bg-muted p-1 rounded">{JSON.stringify(log.details || {})}</code>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{log.ip_address || "N/A"}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {new Date(log.created_at).toLocaleString()}
                      </TableCell>
                    </TableRow>
                  )
                })}
                {displayLogs.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      No logs found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
