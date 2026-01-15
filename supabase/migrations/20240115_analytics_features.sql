-- Migration: Analytics Features
-- Adds story points, time tracking, and velocity tracking support

-- Add analytics columns to tasks table
DO $$
BEGIN
    -- Story points
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tasks' AND column_name = 'story_points') THEN
        ALTER TABLE tasks ADD COLUMN story_points INT;
    END IF;

    -- Time tracking
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tasks' AND column_name = 'estimated_hours') THEN
        ALTER TABLE tasks ADD COLUMN estimated_hours DECIMAL(10, 2);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tasks' AND column_name = 'actual_hours') THEN
        ALTER TABLE tasks ADD COLUMN actual_hours DECIMAL(10, 2);
    END IF;

    -- Completion tracking
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tasks' AND column_name = 'completed_at') THEN
        ALTER TABLE tasks ADD COLUMN completed_at TIMESTAMPTZ;
    END IF;
END $$;

-- Create velocity view for sprint analytics
CREATE OR REPLACE VIEW sprint_velocity AS
SELECT 
    s.id,
    s.name,
    s.project_id,
    s.start_date,
    s.end_date,
    s.status,
    COUNT(t.id) FILTER (WHERE t.status = 'done') as completed_tasks,
    COUNT(t.id) as total_tasks,
    COALESCE(SUM(t.story_points) FILTER (WHERE t.status = 'done'), 0) as completed_points,
    COALESCE(SUM(t.story_points), 0) as total_points,
    COALESCE(SUM(t.actual_hours) FILTER (WHERE t.status = 'done'), 0) as actual_hours,
    COALESCE(SUM(t.estimated_hours), 0) as estimated_hours
FROM sprints s
LEFT JOIN tasks t ON t.sprint_id = s.id
GROUP BY s.id, s.name, s.project_id, s.start_date, s.end_date, s.status;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_tasks_completed_at ON tasks(completed_at);
CREATE INDEX IF NOT EXISTS idx_tasks_story_points ON tasks(story_points);
CREATE INDEX IF NOT EXISTS idx_tasks_sprint_status ON tasks(sprint_id, status);

-- Function to auto-set completed_at when status changes to 'done'
CREATE OR REPLACE FUNCTION set_task_completed_at()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'done'::task_status AND OLD.status != 'done'::task_status THEN
        NEW.completed_at = NOW();
    ELSIF NEW.status != 'done'::task_status THEN
        NEW.completed_at = NULL;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for auto-completion tracking
DROP TRIGGER IF EXISTS trigger_set_task_completed_at ON tasks;
CREATE TRIGGER trigger_set_task_completed_at
    BEFORE UPDATE ON tasks
    FOR EACH ROW
    EXECUTE FUNCTION set_task_completed_at();

