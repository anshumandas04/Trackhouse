-- Enable RLS
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
ALTER TABLE blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE wires ENABLE ROW LEVEL SECURITY;

-- BLOCKS POLICIES
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON blocks;
CREATE POLICY "Enable all access for authenticated users" ON blocks
  FOR ALL USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- WIRES POLICIES
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON wires;
CREATE POLICY "Enable all access for authenticated users" ON wires
  FOR ALL USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- Verify grants
GRANT ALL ON blocks TO authenticated;
GRANT ALL ON wires TO authenticated;
GRANT ALL ON items TO authenticated;
