-- Migration: Add start_date and end_date to courses table
-- This migration adds date constraints for course access control

-- Add start_date column (nullable, can be set later)
ALTER TABLE courses 
ADD COLUMN IF NOT EXISTS start_date DATE;

-- Add end_date column (nullable, can be set later)
ALTER TABLE courses 
ADD COLUMN IF NOT EXISTS end_date DATE;

-- Add index for date range queries
CREATE INDEX IF NOT EXISTS idx_courses_date_range ON courses(start_date, end_date);

-- Add comment
COMMENT ON COLUMN courses.start_date IS 'Course start date - students cannot access content before this date';
COMMENT ON COLUMN courses.end_date IS 'Course end date - students cannot access content after this date';

