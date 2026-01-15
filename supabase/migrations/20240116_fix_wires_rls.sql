-- Fix RLS policies for wires table - add missing UPDATE policy
-- The INSERT and DELETE policies already exist in canvas_extension.sql
-- This adds the missing UPDATE policy for authenticated users

-- Check if UPDATE policy exists, if not create it
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'wires' 
        AND policyname = 'Allow members to update wires'
    ) THEN
        CREATE POLICY "Allow members to update wires" ON wires 
            FOR UPDATE 
            USING (auth.role() = 'authenticated');
    END IF;
END $$;

