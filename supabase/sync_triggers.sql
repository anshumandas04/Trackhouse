-- =====================================================
-- CANVAS <-> PROJECT SYNCHRONIZATION
-- Triggers to match Blocks and Tasks
-- =====================================================

-- 1. Sync Block changes to Task
CREATE OR REPLACE FUNCTION sync_block_to_task()
RETURNS TRIGGER AS $$
BEGIN
  -- Only proceed if the block is linked to a task
  IF NEW.task_id IS NOT NULL THEN
    UPDATE tasks
    SET
      title = NEW.title,
      description = NEW.description,
      status = COALESCE(NEW.status, 'todo')::task_status, -- Cast text to enum
      priority = COALESCE(NEW.priority, 'medium'),
      assignee_id = NEW.owner_id,
      due_date = NEW.end_time,
      updated_at = NOW()
    WHERE id = NEW.task_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_block_update_sync_task
  AFTER UPDATE ON blocks
  FOR EACH ROW
  WHEN (NEW.task_id IS NOT NULL)
  EXECUTE FUNCTION sync_block_to_task();


-- 2. Sync Task changes to Block
CREATE OR REPLACE FUNCTION sync_task_to_block()
RETURNS TRIGGER AS $$
BEGIN
  -- Update all blocks linked to this task
  UPDATE blocks
  SET
    title = NEW.title,
    description = NEW.description,
    status = NEW.status::text, -- Cast enum to text
    priority = NEW.priority,
    owner_id = NEW.assignee_id,
    end_time = NEW.due_date,
    updated_at = NOW()
  WHERE task_id = NEW.id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_task_update_sync_block
  AFTER UPDATE ON tasks
  FOR EACH ROW
  EXECUTE FUNCTION sync_task_to_block();
