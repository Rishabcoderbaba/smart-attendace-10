import { create } from "zustand"
import type { AttendanceSession, Attendance } from "@/lib/types/database"

interface AttendanceState {
  activeSession: AttendanceSession | null
  attendanceRecords: Attendance[]
  setActiveSession: (session: AttendanceSession | null) => void
  setAttendanceRecords: (records: Attendance[]) => void
  addAttendanceRecord: (record: Attendance) => void
  updateAttendanceRecord: (id: string, status: Attendance["status"]) => void
}

export const useAttendanceStore = create<AttendanceState>((set) => ({
  activeSession: null,
  attendanceRecords: [],
  setActiveSession: (activeSession) => set({ activeSession }),
  setAttendanceRecords: (attendanceRecords) => set({ attendanceRecords }),
  addAttendanceRecord: (record) =>
    set((state) => ({
      attendanceRecords: [...state.attendanceRecords, record],
    })),
  updateAttendanceRecord: (id, status) =>
    set((state) => ({
      attendanceRecords: state.attendanceRecords.map((r) => (r.id === id ? { ...r, status } : r)),
    })),
}))
