CREATE TABLE IF NOT EXISTS project_audit (
 sequence INTEGER PRIMARY KEY, project_id TEXT NOT NULL, action TEXT NOT NULL,
 status TEXT NOT NULL, version INTEGER NOT NULL, at INTEGER NOT NULL DEFAULT(unixepoch())
);
CREATE TRIGGER IF NOT EXISTS trim_audit AFTER INSERT ON project_audit BEGIN
 DELETE FROM project_audit WHERE sequence<=new.sequence-500;
END;
CREATE TRIGGER IF NOT EXISTS audit_insert AFTER insert ON projects BEGIN
 INSERT INTO project_audit(project_id,action,status,version) VALUES(new.id,'insert',new.status,new.version);
END;
CREATE TRIGGER IF NOT EXISTS audit_update AFTER update ON projects BEGIN
 INSERT INTO project_audit(project_id,action,status,version) VALUES(new.id,'update',new.status,new.version);
END;
CREATE TRIGGER IF NOT EXISTS audit_delete AFTER delete ON projects BEGIN
 INSERT INTO project_audit(project_id,action,status,version) VALUES(old.id,'delete',old.status,old.version);
END;
