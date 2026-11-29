#!/usr/bin/env bash
# Usage: ./test.sh https://your-site.example   (or http://127.0.0.1:8080 with python3 serve.py running)
# Checks that missing routes return a real 404 and real routes return 200.
BASE="${1:-http://127.0.0.1:8080}"
fail=0
check () {
  want="$1"; path="$2"
  got=$(curl -s -o /dev/null -w "%{http_code}" "$BASE$path")
  label="$path"; [ ${#label} -gt 60 ] && label="[${#path}-character path]"
  if [ "$got" = "$want" ]; then echo "ok    $want  $label"; else echo "FAIL  want $want got $got  $label"; fail=1; fi
}
check 404 /this-does-not-exist
check 404 /a/b/c/nope
check 404 "/x?utm=1&q=%20"
check 404 /UPPER/Case/
check 404 /bad%E0%A4%A
check 404 /weather/moon/nope
check 404 "/$(printf 'a%.0s' $(seq 1 2000))"
check 200 /
check 200 /weather/moon
check 200 /kit
check 404 /kit/nope
size=$(curl -s "$BASE/this-does-not-exist" | wc -c)
if [ "$size" -gt 512 ]; then echo "ok    404 body is $size bytes"; else echo "FAIL  404 body only $size bytes"; fail=1; fi
head=$(curl -sI "$BASE/zzz" | head -1)
echo "HEAD  $head"
exit $fail
