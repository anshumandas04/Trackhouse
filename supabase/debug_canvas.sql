-- DEBUG SCRIPT: Run this to check EVERYTHING about the wires table

-- 1. Check Table Structure & Constraints
SELECT 
    column_name, 
    data_type, 
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'wires';

-- 2. Check Active RLS Policies
SELECT 
    tablename, 
    policyname, 
    cmd, 
    qual 
FROM pg_policies 
WHERE tablename = 'wires';

-- 3. Check for Triggers (that might be failing invisibly)
SELECT 
    event_object_table as table_name, 
    trigger_name, 
    event_manipulation as event,
    action_statement as definition
FROM information_schema.triggers 
WHERE event_object_table = 'wires';

-- 4. Check actual row count vs what you see
SELECT count(*) as total_wires FROM wires;

-- 5. Try a Test Insert (Rollback immediately so it doesn't mess data)
BEGIN;
INSERT INTO wires (
    id, 
    canvas_id, 
    source_block_id, 
    target_block_id, 
    source_anchor, 
    target_anchor, 
    wire_type
) VALUES (
    '00000000-0000-0000-0000-000000000000', 
    'test-canvas', 
    'test-source', 
    'test-target', 
    'right', 
    'left', 
    'depends_on'
) RETURNING *;
ROLLBACK;
