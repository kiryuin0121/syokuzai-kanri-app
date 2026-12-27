-- 検査用。今あるデータが、DB の変更の後も残るかを確かめる。
-- 2人が同じ名前の品を持つ、空の値がある、など、本番で起こりうる重なりを入れておく
INSERT INTO "user" (id, name, email, "emailVerified", image, "createdAt", "updatedAt") VALUES
  ('seed-1', 'seed', 'seed-1@example.com', false, null, now(), now()),
  ('seed-2', 'seed', 'seed-2@example.com', true, 'https://example.com/a.png', now(), now());
INSERT INTO "account" (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt") VALUES
  ('seed-1', 'seed-1', 'credential', 'seed-1', 'not-a-real-hash', now(), now()),
  ('seed-2', 'seed-2', 'credential', 'seed-2', null, now(), now());
INSERT INTO "session" (id, "expiresAt", token, "createdAt", "updatedAt", "ipAddress", "userAgent", "userId") VALUES
  ('seed-1', now() + interval '1 day', 'seed-1', now(), now(), '127.0.0.1', 'seed', 'seed-1'),
  ('seed-2', now() + interval '1 day', 'seed-2', now(), now(), null, null, 'seed-1');
INSERT INTO "verification" (id, identifier, value, "expiresAt") VALUES
  ('seed-1', 'seed', 'seed', now()), ('seed-2', 'seed', 'seed', now());
INSERT INTO "rate_limit" (id, key, count, "lastRequest") VALUES
  ('seed-1', 'seed-1', 1, 1), ('seed-2', 'seed-2', 1, 1);
INSERT INTO "item" (id, "userId", "candidateId", name, icon, category, subcategory, state, due, "createdAt", "updatedAt") VALUES
  ('00000000-0000-4000-8000-000000000001', 'seed-1', 'ninjin', 'にんじん', 'carrot', '野菜', '根もの・いも', 'aru', '2026-01-31', now(), now()),
  ('00000000-0000-4000-8000-000000000002', 'seed-2', 'ninjin', 'にんじん', 'carrot', '野菜', '根もの・いも', 'suk', null, now(), now()),
  ('00000000-0000-4000-8000-000000000003', 'seed-1', null, '自分で足した品', null, '野菜', null, 'nai', null, now(), now()),
  ('00000000-0000-4000-8000-000000000004', 'seed-1', null, '自分で足した品', null, 'その他', null, 'aru', '2026-02-28', now(), now());
INSERT INTO "change" (id, "userId", "itemId", before, after, bought, "createdAt") VALUES
  ('00000000-0000-4000-8000-000000000005', 'seed-1', '00000000-0000-4000-8000-000000000001', null, '{"name":"にんじん"}', false, now()),
  ('00000000-0000-4000-8000-000000000006', 'seed-1', '00000000-0000-4000-8000-000000000001', '{"name":"にんじん"}', null, true, now());
