"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Save, Loader2, Settings, Shield, Clock, ScanFace } from "lucide-react"
import type { Setting } from "@/lib/types/database"

export default function SettingsPage() {
  const [settings, setSettings] = useState<Record<string, any>>({
    face_recognition_threshold: 0.6,
    late_threshold_minutes: 15,
    low_attendance_threshold: 75,
    attendance_window_minutes: 30,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState("")
  const supabase = createClient()

  useEffect(() => {
    fetchSettings()
  }, [])

  const fetchSettings = async () => {
    setIsLoading(true)
    const { data } = await supabase.from("settings").select("*")

    if (data) {
      const settingsMap: Record<string, any> = {}
      data.forEach((setting: Setting) => {
        settingsMap[setting.key] = setting.value.value
      })
      setSettings(settingsMap)
    }
    setIsLoading(false)
  }

  const handleSave = async () => {
    setIsSaving(true)
    setMessage("")

    try {
      const updates = Object.entries(settings).map(([key, value]) => ({
        key,
        value: { value },
        updated_at: new Date().toISOString(),
      }))

      for (const update of updates) {
        await supabase.from("settings").upsert(update, { onConflict: "key" })
      }

      setMessage("Settings saved successfully!")
    } catch (error) {
      setMessage("Failed to save settings")
    } finally {
      setIsSaving(false)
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
          <h1 className="text-3xl font-bold">System Settings</h1>
          <p className="text-muted-foreground">Configure system-wide settings</p>
        </div>
        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Save Changes
        </Button>
      </div>

      {message && (
        <Alert variant={message.includes("success") ? "default" : "destructive"}>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ScanFace className="h-5 w-5" />
              Face Recognition
            </CardTitle>
            <CardDescription>Configure face recognition sensitivity</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>Recognition Threshold</Label>
                <span className="text-sm font-medium">{settings.face_recognition_threshold}</span>
              </div>
              <Slider
                value={[settings.face_recognition_threshold * 100]}
                onValueChange={([value]) => setSettings({ ...settings, face_recognition_threshold: value / 100 })}
                min={30}
                max={90}
                step={5}
              />
              <p className="text-xs text-muted-foreground">
                Lower values are more strict (fewer false positives), higher values are more lenient
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Attendance Timing
            </CardTitle>
            <CardDescription>Configure attendance time rules</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="late_threshold">Late Threshold (minutes)</Label>
              <Input
                id="late_threshold"
                type="number"
                value={settings.late_threshold_minutes}
                onChange={(e) => setSettings({ ...settings, late_threshold_minutes: Number.parseInt(e.target.value) })}
                min={1}
                max={60}
              />
              <p className="text-xs text-muted-foreground">
                Students arriving after this many minutes will be marked as late
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="attendance_window">Attendance Window (minutes)</Label>
              <Input
                id="attendance_window"
                type="number"
                value={settings.attendance_window_minutes}
                onChange={(e) =>
                  setSettings({ ...settings, attendance_window_minutes: Number.parseInt(e.target.value) })
                }
                min={5}
                max={120}
              />
              <p className="text-xs text-muted-foreground">Time window during which attendance can be marked</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Attendance Thresholds
            </CardTitle>
            <CardDescription>Configure attendance warning thresholds</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>Low Attendance Warning (%)</Label>
                <span className="text-sm font-medium">{settings.low_attendance_threshold}%</span>
              </div>
              <Slider
                value={[settings.low_attendance_threshold]}
                onValueChange={([value]) => setSettings({ ...settings, low_attendance_threshold: value })}
                min={50}
                max={90}
                step={5}
              />
              <p className="text-xs text-muted-foreground">
                Students below this percentage will receive low attendance warnings
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              General Settings
            </CardTitle>
            <CardDescription>Other system configurations</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Enable Email Notifications</Label>
                <p className="text-xs text-muted-foreground">Send email alerts for low attendance</p>
              </div>
              <Switch />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Require Liveness Detection</Label>
                <p className="text-xs text-muted-foreground">Require blink detection for face recognition</p>
              </div>
              <Switch defaultChecked />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Allow Self-Correction</Label>
                <p className="text-xs text-muted-foreground">Allow students to request attendance corrections</p>
              </div>
              <Switch defaultChecked />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
