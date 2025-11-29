-- Row Level Security Policies

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE timetables ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE face_embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE fingerprint_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE correction_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- Helper function to get user role
CREATE OR REPLACE FUNCTION get_user_role(user_uuid UUID)
RETURNS user_role AS $$
  SELECT role FROM users WHERE id = user_uuid;
$$ LANGUAGE sql SECURITY DEFINER;

-- Helper function to check if user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER;

-- Helper function to check if user is teacher
CREATE OR REPLACE FUNCTION is_teacher()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM users WHERE id = auth.uid() AND role = 'teacher'
  );
$$ LANGUAGE sql SECURITY DEFINER;

-- Users policies
CREATE POLICY "Users can view own profile" ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Admin can view all users" ON users
  FOR SELECT USING (is_admin());

CREATE POLICY "Teachers can view students in their class" ON users
  FOR SELECT USING (
    is_teacher() AND class_id IN (
      SELECT id FROM classes WHERE teacher_id = auth.uid()
    )
  );

CREATE POLICY "Admin can insert users" ON users
  FOR INSERT WITH CHECK (is_admin());

CREATE POLICY "Admin can update users" ON users
  FOR UPDATE USING (is_admin());

CREATE POLICY "Users can update own profile" ON users
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Admin can delete users" ON users
  FOR DELETE USING (is_admin());

-- Classes policies
CREATE POLICY "Anyone can view classes" ON classes
  FOR SELECT USING (true);

CREATE POLICY "Admin can manage classes" ON classes
  FOR ALL USING (is_admin());

-- Attendance policies
CREATE POLICY "Students view own attendance" ON attendance
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Teachers view class attendance" ON attendance
  FOR SELECT USING (
    is_teacher() AND class_id IN (
      SELECT id FROM classes WHERE teacher_id = auth.uid()
    )
  );

CREATE POLICY "Admin view all attendance" ON attendance
  FOR SELECT USING (is_admin());

CREATE POLICY "Teachers can mark attendance" ON attendance
  FOR INSERT WITH CHECK (
    is_teacher() AND class_id IN (
      SELECT id FROM classes WHERE teacher_id = auth.uid()
    )
  );

CREATE POLICY "Admin can mark attendance" ON attendance
  FOR INSERT WITH CHECK (is_admin());

CREATE POLICY "Students can mark own attendance via face" ON attendance
  FOR INSERT WITH CHECK (auth.uid() = user_id AND marked_by IN ('face', 'fingerprint'));

CREATE POLICY "Teachers can update attendance" ON attendance
  FOR UPDATE USING (
    is_teacher() AND class_id IN (
      SELECT id FROM classes WHERE teacher_id = auth.uid()
    )
  );

CREATE POLICY "Admin can update attendance" ON attendance
  FOR UPDATE USING (is_admin());

-- Face embeddings policies
CREATE POLICY "Users view own face data" ON face_embeddings
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own face data" ON face_embeddings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own face data" ON face_embeddings
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Admin can view all face data" ON face_embeddings
  FOR SELECT USING (is_admin());

-- Fingerprint data policies
CREATE POLICY "Users view own fingerprint data" ON fingerprint_data
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own fingerprint data" ON fingerprint_data
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own fingerprint data" ON fingerprint_data
  FOR UPDATE USING (auth.uid() = user_id);

-- Correction requests policies
CREATE POLICY "Students view own corrections" ON correction_requests
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Students can create corrections" ON correction_requests
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admin can view all corrections" ON correction_requests
  FOR SELECT USING (is_admin());

CREATE POLICY "Admin can update corrections" ON correction_requests
  FOR UPDATE USING (is_admin());

-- Notifications policies
CREATE POLICY "Users view own notifications" ON notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications" ON notifications
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Admin can create notifications" ON notifications
  FOR INSERT WITH CHECK (is_admin() OR is_teacher());

-- Settings policies
CREATE POLICY "Anyone can view settings" ON settings
  FOR SELECT USING (true);

CREATE POLICY "Admin can manage settings" ON settings
  FOR ALL USING (is_admin());

-- System logs policies
CREATE POLICY "Admin can view logs" ON system_logs
  FOR SELECT USING (is_admin());

CREATE POLICY "System can insert logs" ON system_logs
  FOR INSERT WITH CHECK (true);

-- Attendance sessions policies
CREATE POLICY "Anyone can view sessions" ON attendance_sessions
  FOR SELECT USING (true);

CREATE POLICY "Teachers can manage their sessions" ON attendance_sessions
  FOR ALL USING (is_teacher() AND teacher_id = auth.uid());

CREATE POLICY "Admin can manage all sessions" ON attendance_sessions
  FOR ALL USING (is_admin());
