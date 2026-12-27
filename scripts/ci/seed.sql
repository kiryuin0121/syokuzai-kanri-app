-- 検査用。今あるデータが、DB の変更の後も残るかを確かめるための1組
INSERT INTO "user" (id, name, email, "emailVerified", "createdAt", "updatedAt")
VALUES ('seed', 'seed', 'seed@example.com', false, now(), now());
INSERT INTO "item" (id, "userId", name, category, state, "createdAt", "updatedAt")
VALUES ('00000000-0000-4000-8000-000000000001', 'seed', 'にんじん', '野菜', 'aru', now(), now());
INSERT INTO "change" (id, "userId", "itemId", bought, "createdAt")
VALUES ('00000000-0000-4000-8000-000000000002', 'seed', '00000000-0000-4000-8000-000000000001', false, now());
