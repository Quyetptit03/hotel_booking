-- =============================================================
-- V1: Initial baseline
-- Creates the shared audit trigger function that every business
-- table (added in later migrations) will reuse to keep
-- created_at / updated_at in sync.
-- =============================================================

CREATE OR REPLACE FUNCTION fn_set_audit_columns()
RETURNS TRIGGER AS $$
BEGIN
    -- INSERT: stamp created_at + updated_at
    IF TG_OP = 'INSERT' THEN
        IF NEW.created_at IS NULL THEN
            NEW.created_at := NOW();
        END IF;
        NEW.updated_at := NOW();
        RETURN NEW;

    -- UPDATE: only touch updated_at
    ELSIF TG_OP = 'UPDATE' THEN
        NEW.updated_at := NOW();
        -- Prevent mutating created_at / created_by on update
        NEW.created_at := OLD.created_at;
        NEW.created_by := OLD.created_by;
        RETURN NEW;
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION fn_set_audit_columns() IS
'Trigger function applied to every business table. Maintains created_at, updated_at, and protects created_at/created_by from being overwritten on update.';
