#!/usr/bin/env bash
# 今のデータが入った DB に、この PR の変更を当てて、データが残ることを確かめる。
# 使い方: check-migrations.sh <比べる元のコミット>。空の DB を DATABASE_URL に渡す
set -euo pipefail
base=$1
swap() { rm -rf prisma/migrations && git checkout -q "$1" -- prisma/migrations; }
count() {
  psql "$DATABASE_URL" -Atc 'select (select count(*) from "user"), (select count(*) from "item"), (select count(*) from "change"), (select name || state from "item")'
}

swap "$base"
npx prisma migrate deploy
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -qf scripts/ci/seed.sql
before=$(count)

swap HEAD
npx prisma migrate deploy
after=$(count)
if [ "$before" != "$after" ]; then
  echo "DB の変更の後、データが変わりました: $before → $after" >&2
  exit 1
fi

# schema.prisma を変えたのに、マイグレーションを作り忘れていないか
npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --exit-code
