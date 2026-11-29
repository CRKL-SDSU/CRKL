-- =========================================================================
-- CRKL-Space: Migration 003
-- Add each mission's orbit name, as Launch Library 2 records it, and stop
-- using the orbit's celestial body as the mission's target.
--
-- IMPORTANT:
--   - Run against an existing crkl_db database that already has migration 002.
--   - A new database created from DDL.sql already has this column.
--   - Rerun the ETL afterwards: it fills orbit and sets target_body to NULL
--     for Launch Library 2 missions. Sample data keeps its target_body.
-- =========================================================================

USE crkl_db;

ALTER TABLE missions
    ADD COLUMN orbit VARCHAR(100) AFTER target_body;
