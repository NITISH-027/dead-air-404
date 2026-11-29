# Usage (Windows PowerShell): .\test.ps1 https://your-site.example
param([string]$Base = "http://127.0.0.1:8080")
$fail = 0
function Check($want, $path) {
  $got = curl.exe -s -o NUL -w "%{http_code}" "$Base$path"
  if ($got -eq "$want") { Write-Host "ok    $want  $path" } else { Write-Host "FAIL  want $want got $got  $path"; $script:fail = 1 }
}
Check 404 "/this-does-not-exist"
Check 404 "/a/b/c/nope"
Check 404 "/x?utm=1&q=%20"
Check 404 "/UPPER/Case/"
Check 404 "/bad%E0%A4%A"
Check 404 "/weather/moon/nope"
Check 200 "/"
Check 200 "/weather/moon"
Check 200 "/kit"
Check 404 "/kit/nope"
$len = (curl.exe -s "$Base/this-does-not-exist").Length
if ($len -gt 512) { Write-Host "ok    404 body is $len characters" } else { Write-Host "FAIL  404 body only $len characters"; $fail = 1 }
curl.exe -sI "$Base/zzz" | Select-Object -First 1
exit $fail
