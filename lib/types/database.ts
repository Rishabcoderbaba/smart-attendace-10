export type UserRole = "admin" | "teacher" | "student"
export type AttendanceStatus = "present" | "absent" | "late"
export type MarkedByType = "teacher" | "admin" | "auto" | "face" | "fingerprint"
export type CorrectionStatus = "pending" | "approved" | "rejected"

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  class_id: string | null
  profile_photo_url: string | null
  face_registered: boolean
  fingerprint_registered: boolean
  created_at: string
  updated_at: string
}

export interface Class {
  id: string
  class_name: string
  teacher_id: string | null
  created_at: string
  updated_at: string
  teacher?: User
  students?: User[]
}

export interface Subject {
  id: string
  subject_name: string
  class_id: string
  teacher_id: string | null
  created_at: string
}

export interface Timetable {
  id: string
  class_id: string
  subject_id: string
  day_of_week: number
  start_time: string
  end_time: string
  created_at: string
}

export interface AttendanceSession {
  id: string
  class_id: string
  teacher_id: string | null
  subject_id: string | null
  date: string
  start_time: string
  end_time: string | null
  is_active: boolean
  created_at: string
}

export interface Attendance {
  id: string
  user_id: string
  class_id: string
  session_id: string
  date: string
  status: AttendanceStatus
  marked_by: MarkedByType
  check_in_time: string | null
  confidence_score: number | null
  created_at: string
  updated_at: string
  user?: User
}

export interface FaceEmbedding {
  id: string
  user_id: string
  embedding: number[]
  created_at: string
  updated_at: string
}

export interface FingerprintData {
  id: string
  user_id: string
  template: string
  created_at: string
  updated_at: string
}

export interface CorrectionRequest {
  id: string
  user_id: string
  attendance_id: string
  date: string
  old_status: AttendanceStatus
  new_status_requested: AttendanceStatus
  reason: string
  proof_file_url: string | null
  status: CorrectionStatus
  reviewed_by: string | null
  reviewed_at: string | null
  created_at: string
  user?: User
}

export interface Notification {
  id: string
  user_id: string
  title: string
  message: string
  type: string
  read: boolean
  created_at: string
}

export interface SystemLog {
  id: string
  user_id: string | null
  action: string
  details: Record<string, unknown>
  ip_address: string | null
  created_at: string
}

export interface Setting {
  id: string
  key: string
  value: { value: number | string | boolean }
  updated_at: string
}
