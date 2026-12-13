#!/usr/bin/env bash
# マイグレーションと RLS を一時 Postgres で検証する(本番 DB には接続しない)。
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$HERE/../.." && pwd)"
BIN="${PG_BIN:-/usr/lib/postgresql/16/bin}"
DIR="$(mktemp -d)"; PORT="${PG_TEST_PORT:-55499}"
AS=(); if [ "$(id -u)" = 0 ]; then chown postgres "$DIR"; AS=(runuser -u postgres --); fi   # initdb は root で動かない
"${AS[@]}" "$BIN/initdb" -D "$DIR" -U postgres -A trust >/dev/null
"${AS[@]}" "$BIN/pg_ctl" -D "$DIR" -o "-p $PORT -k $DIR -c listen_addresses=''" -l "$DIR/log" start >/dev/null
trap '"${AS[@]}" "$BIN/pg_ctl" -D "$DIR" stop -m fast >/dev/null; rm -rf "$DIR"' EXIT
P=(psql -h "$DIR" -p "$PORT" -U postgres -v ON_ERROR_STOP=1 -q -X)
"${P[@]}" -c "create database t" >/dev/null
P+=(-d t)
"${P[@]}" -f "$HERE/00_supabase_stub.sql" >/dev/null
for pass in 1 2; do PGOPTIONS="-c client_min_messages=warning" "${P[@]}" -f "$ROOT/supabase/migrations/20261213000000_jp_inquiries.sql" >/dev/null; done   # 2回適用: 再実行安全性
"${P[@]}" -At -f "$HERE/10_rls.sql" 2>&1 | grep -v -e "^$" -e "^service_role" -e "^anon|" -e "^authenticated|" -e "^|" | sed "s/^psql:.*NOTICE:  /  /"
