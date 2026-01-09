-- Create proctoring_videos table
CREATE TABLE IF NOT EXISTS proctoring_videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID REFERENCES exams(id) ON DELETE CASCADE,
  student_id UUID REFERENCES users(id) ON DELETE CASCADE,
  video_path VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Add indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_proctoring_videos_exam_id ON proctoring_videos(exam_id);
CREATE INDEX IF NOT EXISTS idx_proctoring_videos_student_id ON proctoring_videos(student_id);
CREATE INDEX IF NOT EXISTS idx_proctoring_videos_created_at ON proctoring_videos(created_at);

