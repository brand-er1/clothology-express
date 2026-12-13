#!/usr/bin/env bash
# 마이그레이션과 RLS를 임시 Postgres로 검증(운영 DB에는 접속하지 않음).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$HERE/../.." && pwd)"
BIN="${PG_BIN:-/usr/lib/postgresql/16/bin}"
DIR="$(mktemp -d)"; PORT="${PG_TEST_PORT:-55498}"
AS=(); if [ "$(id -u)" = 0 ]; then chown postgres "$DIR"; AS=(runuser -u postgres --); fi   # initdb 는 root 로 실행 불가
"${AS[@]}" "$BIN/initdb" -D "$DIR" -U postgres -A trust >/dev/null
"${AS[@]}" "$BIN/pg_ctl" -D "$DIR" -o "-p $PORT -k $DIR -c listen_addresses=''" -l "$DIR/log" start >/dev/null
trap '"${AS[@]}" "$BIN/pg_ctl" -D "$DIR" stop -m fast >/dev/null; rm -rf "$DIR"' EXIT
P=(psql -h "$DIR" -p "$PORT" -U postgres -v ON_ERROR_STOP=1 -q -X)
"${P[@]}" -c "create database t" >/dev/null
P+=(-d t)
"${P[@]}" -f "$HERE/00_supabase_stub.sql" >/dev/null
# 일본 랜딩 마이그레이션이 이미 있는 프로젝트(공용 관리자)와, 없는 새 프로젝트 둘 다 검증
if [ "${WITH_JP:-1}" = 1 ]; then PGOPTIONS="-c client_min_messages=warning" "${P[@]}" -f "$ROOT/../jp-landing/supabase/migrations/20261213000000_jp_inquiries.sql" >/dev/null; fi
for pass in 1 2; do PGOPTIONS="-c client_min_messages=warning" "${P[@]}" -f "$ROOT/supabase/migrations/20261213100000_kr_inquiries.sql" >/dev/null; done   # 2번 적용: 재실행 안전성
"${P[@]}" -At -f "$HERE/10_rls.sql" 2>&1 | grep -v -e "^$" -e "^service_role" -e "^anon|" -e "^authenticated|" -e "^|" | sed "s/^psql:.*NOTICE:  /  /"
