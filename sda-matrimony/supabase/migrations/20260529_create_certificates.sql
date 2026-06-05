-- Migration: Create Certificates Table and Security Policies
-- Date: 2026-05-29
-- Author: Senior Full-Stack Engineer

-- Create custom document type enum
CREATE TYPE document_type_enum AS ENUM (
  'church_membership',
  'baptism',
  'education',
  'employment',
  'identity'
);

-- Create custom verification status enum
CREATE TYPE verification_status_enum AS ENUM (
  'pending',
  'verified',
  'rejected',
  'flagged'
);

-- Create certificates table
CREATE TABLE IF NOT EXISTS certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL, -- FK to auth.users or profiles table
  document_type document_type_enum NOT NULL,
  file_url TEXT NOT NULL,
  ocr_text TEXT,
  extracted_fields JSONB NOT NULL DEFAULT '{}'::jsonb,
  llm_analysis JSONB NOT NULL DEFAULT '{}'::jsonb,
  trust_score INT NOT NULL CHECK (trust_score >= 0 AND trust_score <= 100),
  status verification_status_enum NOT NULL DEFAULT 'pending',
  reviewer_id UUID,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);

-- Add foreign key constraint (assuming profiles table has an id field mapped to user ID)
-- ALTER TABLE certificates ADD CONSTRAINT fk_certificates_profile FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE;

-- Create high-performance indexes
CREATE INDEX IF NOT EXISTS idx_certificates_profile_id ON certificates (profile_id);
CREATE INDEX IF NOT EXISTS idx_certificates_status ON certificates (status);
CREATE INDEX IF NOT EXISTS idx_certificates_document_type ON certificates (document_type);

-- Enable Row Level Security (RLS)
ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;

-- Create Security Policies

-- Policy 1: Members can select/view their own certificates
CREATE POLICY "Users can only view their own certificates"
  ON certificates
  FOR SELECT
  USING (auth.uid() = profile_id);

-- Policy 2: Members can insert their own certificates
CREATE POLICY "Users can upload their own certificates"
  ON certificates
  FOR INSERT
  WITH CHECK (auth.uid() = profile_id);

-- Policy 3: Admins can perform all actions on all certificates
CREATE POLICY "Admins can view and manage all certificates"
  ON certificates
  FOR ALL
  USING (
    -- Checks if current user has an admin role (adjust condition to match your specific app roles schema)
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND (role = 'admin' OR is_admin = true)
    )
  );
