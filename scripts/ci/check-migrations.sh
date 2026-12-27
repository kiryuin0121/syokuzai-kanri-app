#!/usr/bin/env bash
# 今のデータが入った DB に、この PR の変更を当てて、データが残ることを確かめる。
# 使い方: check-migrations.sh <比べる元のコミット>。空の DB を DATABASE_URL に渡す
set -euo pipefail
base=$(git merge-base "$1" HEAD)
work=$(mktemp -d)
swap() { rm -rf prisma/migrations && git checkout -q "$1" -- prisma/migrations; }
dump() {
  local tables sql='select json_build_object('
  tables=$(psql "$DATABASE_URL" -Atc "select tablename from pg_tables where schemaname = 'public' and tablename <> '_prisma_migrations' order by 1" | tr -d '\r')
  for table in $tables; do sql+="'$table', (select json_agg(to_jsonb(t) order by to_jsonb(t)::text) from \"$table\" t),"; done
  psql "$DATABASE_URL" -Atc "${sql%,})" > "$1"
}

swap "$base"
npx prisma migrate deploy
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -qf scripts/ci/seed.sql
dump "$work/before.json"

swap HEAD
npx prisma migrate deploy
dump "$work/after.json"
node scripts/ci/check-data.mjs "$work/before.json" "$work/after.json" "$base"

# schema.prisma を変えたのに、マイグレーションを作り忘れていないか
npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code
