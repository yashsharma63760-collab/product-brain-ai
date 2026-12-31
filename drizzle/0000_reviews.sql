CREATE TABLE pb_snapshots (
 owner TEXT PRIMARY KEY,
 revision TEXT NOT NULL,
 payload TEXT NOT NULL,
 updated INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE pb_reviews (
 owner TEXT PRIMARY KEY,
 code TEXT NOT NULL UNIQUE,
 choices TEXT NOT NULL,
 expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE pb_votes (
 code TEXT NOT NULL REFERENCES pb_reviews(code) ON DELETE CASCADE,
 voter TEXT NOT NULL,
 choice INTEGER NOT NULL,
 PRIMARY KEY(code,voter)
);
