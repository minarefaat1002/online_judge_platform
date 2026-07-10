#!/bin/sh
set -eu

TIME_LIMIT_MS="${TIME_LIMIT_MS:-10000}"
MAX_OUTPUT_BYTES="${MAX_OUTPUT_BYTES:-1048576}"
TIME_LIMIT_SECONDS=$(awk "BEGIN { printf \"%.3f\", $TIME_LIMIT_MS / 1000 }")

mkdir -p outputs

normalize_output() {
  awk '
    {
      sub(/\r$/, "")
      sub(/[ \t]+$/, "")
      lines[NR] = $0
    }
    END {
      start = 1
      end = NR
      while (start <= end && lines[start] ~ /^[ \t]*$/) start++
      while (end >= start && lines[end] ~ /^[ \t]*$/) end--
      if (start <= end) sub(/^[ \t]+/, "", lines[start])
      for (i = start; i <= end; i++) print lines[i]
    }
  ' "$1"
}

node --check source/main.js > /dev/null 2> outputs/compile.err || exit 100

for input in tests/*.in; do
  name="$(basename "$input" .in)"
  timeout "$TIME_LIMIT_SECONDS" node source/main.js < "$input" > "outputs/$name.out" 2> "outputs/$name.err" || code=$?
  code="${code:-0}"
  if [ "$code" -eq 124 ]; then
    echo "$name" > outputs/failed-test.txt
    exit 124
  fi
  if [ "$code" -ne 0 ]; then
    echo "$name" > outputs/failed-test.txt
    exit 101
  fi
  bytes="$(wc -c < "outputs/$name.out")"
  if [ "$bytes" -gt "$MAX_OUTPUT_BYTES" ]; then
    echo "$name" > outputs/failed-test.txt
    exit 102
  fi
  normalize_output "outputs/$name.out" > /tmp/actual.out
  normalize_output "expected/$name.out" > /tmp/expected.out
  if ! cmp -s /tmp/actual.out /tmp/expected.out; then
    echo "$name" > outputs/failed-test.txt
    exit 103
  fi
  unset code
done
