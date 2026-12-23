CREATE TRIGGER IF NOT EXISTS remove_history AFTER DELETE ON projects BEGIN
 DELETE FROM revisions WHERE id=old.id;
END;
