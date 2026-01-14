-- =====================================================
-- CANVAS EXTENSION SCHEMA
-- This is an ADD-ONLY migration. Run after schema.sql
-- Does NOT modify existing tables.
-- =====================================================

-- Block type enum (extends task types)
CREATE TYPE block_type AS ENUM ('task', 'bug', 'feature', 'meeting', 'note', 'idea');
CREATE TYPE wire_type AS ENUM ('depends_on', 'blocked_by', 'related', 'sequence');

-- Canvases (one per project for now)
CREATE TABLE canvases (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL DEFAULT 'Main Canvas',
  description TEXT,
  
  -- Viewport state (for restoring user position)
  viewport_x DECIMAL DEFAULT 0,
  viewport_y DECIMAL DEFAULT 0,
  zoom_level DECIMAL DEFAULT 1.0,
  
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  
  UNIQUE(project_id)  -- One canvas per project initially
);

-- Blocks on canvas (can be linked to tasks or standalone)
CREATE TABLE blocks (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  canvas_id UUID REFERENCES canvases(id) ON DELETE CASCADE NOT NULL,
  
  -- Optional link to existing task (for integration)
  task_id UUID REFERENCES tasks(id) ON DELETE SET NULL,
  
  -- Block type
  block_type block_type DEFAULT 'task' NOT NULL,
  
  -- Content (used if not linked to task)
  title TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'todo',
  priority TEXT DEFAULT 'medium',
  
  -- Canvas position (in canvas units)
  x DECIMAL NOT NULL DEFAULT 100,
  y DECIMAL NOT NULL DEFAULT 100,
  width DECIMAL NOT NULL DEFAULT 220,
  height DECIMAL NOT NULL DEFAULT 120,
  
  -- Time scheduling (optional)
  start_time TIMESTAMPTZ,
  end_time TIMESTAMPTZ,
  is_time_locked BOOLEAN DEFAULT FALSE,
  
  -- Owner
  owner_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  
  -- Flexible metadata store
  -- { images: [], links: [], checklist: [], color: '#hex' }
  metadata JSONB DEFAULT '{}',
  
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Wires connecting blocks
CREATE TABLE wires (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  canvas_id UUID REFERENCES canvases(id) ON DELETE CASCADE NOT NULL,
  
  -- Connection endpoints
  source_block_id UUID REFERENCES blocks(id) ON DELETE CASCADE NOT NULL,
  target_block_id UUID REFERENCES blocks(id) ON DELETE CASCADE NOT NULL,
  
  -- Anchor points (where wire attaches)
  source_anchor TEXT DEFAULT 'right' CHECK (source_anchor IN ('top', 'bottom', 'left', 'right')),
  target_anchor TEXT DEFAULT 'left' CHECK (target_anchor IN ('top', 'bottom', 'left', 'right')),
  
  -- Wire semantics
  wire_type wire_type DEFAULT 'depends_on' NOT NULL,
  label TEXT,
  line_style TEXT DEFAULT 'solid' CHECK (line_style IN ('solid', 'dashed')),
  
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  
  -- Prevent duplicate wires
  UNIQUE(source_block_id, target_block_id)
);

-- Indexes for performance
CREATE INDEX idx_blocks_canvas ON blocks(canvas_id);
CREATE INDEX idx_blocks_task ON blocks(task_id);
CREATE INDEX idx_wires_canvas ON wires(canvas_id);
CREATE INDEX idx_wires_source ON wires(source_block_id);
CREATE INDEX idx_wires_target ON wires(target_block_id);

-- Enable RLS
ALTER TABLE canvases ENABLE ROW LEVEL SECURITY;
ALTER TABLE blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE wires ENABLE ROW LEVEL SECURITY;

-- RLS Policies (same pattern as existing tables)
-- READ: All authenticated users
CREATE POLICY "Allow read for authenticated" ON canvases FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Allow read for authenticated" ON blocks FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Allow read for authenticated" ON wires FOR SELECT USING (auth.role() = 'authenticated');

-- WRITE: Admin full access
CREATE POLICY "Allow admin full access" ON canvases FOR ALL USING (is_admin());
CREATE POLICY "Allow admin full access" ON blocks FOR ALL USING (is_admin());
CREATE POLICY "Allow admin full access" ON wires FOR ALL USING (is_admin());

-- Members can create/update blocks and wires (not canvases)
CREATE POLICY "Allow members to create blocks" ON blocks FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Allow members to update blocks" ON blocks FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Allow members to delete own blocks" ON blocks FOR DELETE USING (auth.uid() = owner_id OR is_admin());

CREATE POLICY "Allow members to create wires" ON wires FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Allow members to delete wires" ON wires FOR DELETE USING (auth.role() = 'authenticated');

-- Function to auto-create canvas when project is created
CREATE OR REPLACE FUNCTION create_canvas_for_project()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO canvases (project_id, name)
  VALUES (NEW.id, NEW.name || ' Canvas');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger: Auto-create canvas for new projects
CREATE TRIGGER on_project_created_create_canvas
  AFTER INSERT ON projects
  FOR EACH ROW EXECUTE FUNCTION create_canvas_for_project();
