"use client"

import { useEffect, type ReactNode } from "react"
import { useRouter, usePathname } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { useAuthStore } from "@/lib/store/auth-store"
import type { User } from "@/lib/types/database"

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const router = useRouter()
  const pathname = usePathname()
  const { setUser, setLoading, user } = useAuthStore()
  const supabase = createClient()

  useEffect(() => {
    const getUser = async () => {
      setLoading(true)

      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (session?.user) {
        const { data: userData } = await supabase.from("users").select("*").eq("id", session.user.id).single()

        if (userData) {
          setUser(userData as User)
        } else {
          setUser(null)
        }
      } else {
        setUser(null)
      }

      setLoading(false)
    }

    getUser()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_IN" && session?.user) {
        const { data: userData } = await supabase.from("users").select("*").eq("id", session.user.id).single()

        if (userData) {
          setUser(userData as User)
        }
      } else if (event === "SIGNED_OUT") {
        setUser(null)
        router.push("/login")
      }
    })

    return () => subscription.unsubscribe()
  }, [supabase, setUser, setLoading, router])

  // Route protection based on role
  useEffect(() => {
    if (!user) return

    const roleRoutes: Record<string, string> = {
      admin: "/admin",
      teacher: "/teacher",
      student: "/student",
    }

    const allowedPath = roleRoutes[user.role]

    if (pathname.startsWith("/admin") && user.role !== "admin") {
      router.push(allowedPath)
    } else if (pathname.startsWith("/teacher") && user.role !== "teacher") {
      router.push(allowedPath)
    } else if (pathname.startsWith("/student") && user.role !== "student") {
      router.push(allowedPath)
    }
  }, [user, pathname, router])

  return <>{children}</>
}
