-- CLEANUP MIGRATION: Remove all conflicting policies

-- BLOCKS CLEANUP
DROP POLICY IF EXISTS "Admin full access to blocks" ON blocks;
DROP POLICY IF EXISTS "Allow admin full access" ON blocks;
DROP POLICY IF EXISTS "Allow members to create blocks" ON blocks;
DROP POLICY IF EXISTS "Allow members to update blocks" ON blocks;
DROP POLICY IF EXISTS "Members can create blocks" ON blocks;
DROP POLICY IF EXISTS "Members can delete own blocks" ON blocks;
DROP POLICY IF EXISTS "Members can move own blocks" ON blocks;
DROP POLICY IF EXISTS "blocks_delete" ON blocks;
DROP POLICY IF EXISTS "blocks_insert" ON blocks;
DROP POLICY IF EXISTS "blocks_select" ON blocks;
DROP POLICY IF EXISTS "blocks_update" ON blocks;
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON blocks; -- Re-creating below

-- WIRES CLEANUP
DROP POLICY IF EXISTS "Allow members to update wires" ON wires;
DROP POLICY IF EXISTS "Authenticated read wires" ON wires;
DROP POLICY IF EXISTS "Authenticated write wires" ON wires;
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON wires; -- Re-creating below

-- RE-APPLY SINGLE CLEAN POLICY
CREATE POLICY "Enable all access for authenticated users" ON blocks
  FOR ALL USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Enable all access for authenticated users" ON wires
  FOR ALL USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- GRANT PERMISSIONS (Just in case)
GRANT ALL ON blocks TO authenticated;
GRANT ALL ON wires TO authenticated;
