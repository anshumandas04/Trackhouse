-- Document uploads
CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_type TEXT NOT NULL,
  uploaded_by UUID REFERENCES profiles(id),
  parsed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Task attachments
CREATE TABLE IF NOT EXISTS attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  block_id UUID REFERENCES blocks(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  uploaded_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Comments (Replacing task_notes or extending? Let's use a new table for clarity as per prompt)
CREATE TABLE IF NOT EXISTS comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  block_id UUID REFERENCES blocks(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Activity log
CREATE TABLE IF NOT EXISTS activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  canvas_id UUID REFERENCES canvases(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id),
  action TEXT NOT NULL, -- 'created', 'updated', 'deleted', 'commented'
  entity_type TEXT NOT NULL, -- 'block', 'wire', 'comment'
  entity_id UUID,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Extend blocks table (Safe alterations)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'blocks' AND column_name = 'difficulty') THEN
        ALTER TABLE blocks ADD COLUMN difficulty TEXT CHECK (difficulty IN ('easy', 'medium', 'hard', 'urgent'));
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'blocks' AND column_name = 'completion_percentage') THEN
        ALTER TABLE blocks ADD COLUMN completion_percentage INT DEFAULT 0;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'blocks' AND column_name = 'estimated_hours') THEN
        ALTER TABLE blocks ADD COLUMN estimated_hours DECIMAL;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'blocks' AND column_name = 'actual_hours') THEN
        ALTER TABLE blocks ADD COLUMN actual_hours DECIMAL;
    END IF;
END $$;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_comments_block ON comments(block_id);
CREATE INDEX IF NOT EXISTS idx_attachments_block ON attachments(block_id);
CREATE INDEX IF NOT EXISTS idx_activity_canvas ON activity_log(canvas_id);

-- RLS Policies (Basic)
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to view/create (refine later for project members)
CREATE POLICY "Allow all auth users for documents" ON documents FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Allow all auth users for attachments" ON attachments FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Allow all auth users for comments" ON comments FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Allow all auth users for activity" ON activity_log FOR ALL USING (auth.role() = 'authenticated');
