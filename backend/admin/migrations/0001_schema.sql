CREATE TABLE IF NOT EXISTS projects (
 id TEXT PRIMARY KEY NOT NULL,
 data TEXT NOT NULL CHECK(json_valid(data) AND length(data)<=16000),
 volume TEXT GENERATED ALWAYS AS (json_extract(data,'$.volume')) STORED NOT NULL
 CHECK(volume IN ('atlasai','weather','full-stack','computer-science')),
 status TEXT GENERATED ALWAYS AS (json_extract(data,'$.status')) STORED NOT NULL
 CHECK(status IN ('draft','published','archived')),
 position INTEGER GENERATED ALWAYS AS (json_extract(data,'$.position')) STORED NOT NULL CHECK(position BETWEEN 0 AND 9999),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>0),
 created INTEGER NOT NULL DEFAULT(unixepoch()),
 updated INTEGER NOT NULL DEFAULT(unixepoch())
);
CREATE INDEX IF NOT EXISTS catalog ON projects(status,volume,position,id);
CREATE TABLE IF NOT EXISTS revisions (
 id TEXT NOT NULL, version INTEGER NOT NULL, data TEXT NOT NULL, changed INTEGER NOT NULL,
 PRIMARY KEY(id,version)
);
CREATE TRIGGER IF NOT EXISTS remember BEFORE UPDATE ON projects BEGIN
 INSERT INTO revisions VALUES(old.id,old.version,old.data,unixepoch());
 DELETE FROM revisions WHERE id=old.id AND version<=old.version-20;
END;
CREATE TABLE IF NOT EXISTS owner (id INTEGER PRIMARY KEY CHECK(id=1), subject TEXT UNIQUE NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (
 token TEXT PRIMARY KEY, subject TEXT NOT NULL, csrf TEXT NOT NULL, issued INTEGER NOT NULL, expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS expiry ON sessions(expires);
CREATE TABLE IF NOT EXISTS challenges (
 state TEXT PRIMARY KEY, browser TEXT NOT NULL, nonce TEXT NOT NULL, verifier TEXT NOT NULL, expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS attempts (bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE TRIGGER IF NOT EXISTS capacity BEFORE INSERT ON projects
WHEN (SELECT count(*) FROM projects)>=40 AND NOT EXISTS(SELECT 1 FROM projects WHERE id=new.id)
BEGIN SELECT RAISE(ABORT,'catalog full'); END;
