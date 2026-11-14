@echo off
cd /d "D:\AIproject\小红书运营\server"
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort 8799 -State Listen -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }"
if not errorlevel 1 exit /b 0
"C:\Program Files\nodejs\node.exe" dev-server.mjs >> local.out.log 2>&1
