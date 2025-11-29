"use client"

import type React from "react"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Calendar,
  BarChart3,
  Settings,
  LogOut,
  ClipboardList,
  ScanFace,
  Bell,
  FileText,
  BookOpen,
  History,
  UserCircle,
  Fingerprint,
} from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/lib/store/auth-store"
import type { UserRole } from "@/lib/types/database"

interface SidebarProps {
  role: UserRole
}

const menuItems: Record<UserRole, Array<{ label: string; icon: React.ElementType; href: string }>> = {
  admin: [
    { label: "Dashboard", icon: LayoutDashboard, href: "/admin" },
    { label: "Users", icon: Users, href: "/admin/users" },
    { label: "Classes", icon: GraduationCap, href: "/admin/classes" },
    { label: "Subjects", icon: BookOpen, href: "/admin/subjects" },
    { label: "Timetable", icon: Calendar, href: "/admin/timetable" },
    { label: "Attendance", icon: ClipboardList, href: "/admin/attendance" },
    { label: "Corrections", icon: FileText, href: "/admin/corrections" },
    { label: "Analytics", icon: BarChart3, href: "/admin/analytics" },
    { label: "Notifications", icon: Bell, href: "/admin/notifications" },
    { label: "System Logs", icon: History, href: "/admin/logs" },
    { label: "Settings", icon: Settings, href: "/admin/settings" },
  ],
  teacher: [
    { label: "Dashboard", icon: LayoutDashboard, href: "/teacher" },
    { label: "Take Attendance", icon: ScanFace, href: "/teacher/attendance" },
    { label: "My Classes", icon: GraduationCap, href: "/teacher/classes" },
    { label: "Students", icon: Users, href: "/teacher/students" },
    { label: "Reports", icon: BarChart3, href: "/teacher/reports" },
    { label: "Schedule", icon: Calendar, href: "/teacher/schedule" },
    { label: "Notifications", icon: Bell, href: "/teacher/notifications" },
  ],
  student: [
    { label: "Dashboard", icon: LayoutDashboard, href: "/student" },
    { label: "Mark Attendance", icon: ScanFace, href: "/student/attendance" },
    { label: "My Attendance", icon: ClipboardList, href: "/student/history" },
    { label: "Face Registration", icon: ScanFace, href: "/student/face-register" },
    { label: "Fingerprint", icon: Fingerprint, href: "/student/fingerprint" },
    { label: "Corrections", icon: FileText, href: "/student/corrections" },
    { label: "Schedule", icon: Calendar, href: "/student/schedule" },
    { label: "Notifications", icon: Bell, href: "/student/notifications" },
    { label: "Profile", icon: UserCircle, href: "/student/profile" },
  ],
}

export function Sidebar({ role }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, logout } = useAuthStore()
  const supabase = createClient()

  const handleLogout = async () => {
    await supabase.auth.signOut()
    logout()
    router.push("/login")
  }

  const items = menuItems[role]

  return (
    <div className="flex flex-col h-full w-64 bg-card border-r">
      <div className="p-6 border-b">
        <h1 className="text-xl font-bold text-primary">Smart Attendance</h1>
        <p className="text-sm text-muted-foreground capitalize">{role} Panel</p>
      </div>

      <ScrollArea className="flex-1 px-3 py-4">
        <nav className="space-y-1">
          {items.map((item) => {
            const isActive = pathname === item.href || (item.href !== `/${role}` && pathname.startsWith(item.href))

            return (
              <Link key={item.href} href={item.href}>
                <Button
                  variant={isActive ? "secondary" : "ghost"}
                  className={cn("w-full justify-start gap-3", isActive && "bg-primary/10 text-primary")}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Button>
              </Link>
            )
          })}
        </nav>
      </ScrollArea>

      <div className="p-4 border-t">
        <div className="flex items-center gap-3 mb-4 p-2">
          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
            <UserCircle className="h-6 w-6 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user?.name}</p>
            <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
          </div>
        </div>
        <Button variant="outline" className="w-full justify-start gap-3 bg-transparent" onClick={handleLogout}>
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
      </div>
    </div>
  )
}
