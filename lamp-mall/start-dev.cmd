@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion
cd /d "%~dp0"
echo ============================================
echo  LUMINA 灯具商城 - 开发服务器
echo  本机访问:
echo    顾客端: http://localhost:5173/
echo    商家端: http://localhost:5173/merchant/
echo    管理端: http://localhost:5173/admin/
echo.
echo  局域网访问（同一 Wi-Fi / 局域网的其他电脑）:
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do (
  set "ip=%%a"
  set "ip=!ip: =!"
  echo    顾客端: http://!ip!:5173/
  echo    商家端: http://!ip!:5173/merchant/
  echo    管理端: http://!ip!:5173/admin/
)
echo.
echo  关闭此窗口即停止服务
echo ============================================
call npm run dev
echo.
echo 服务已停止，按任意键关闭窗口...
pause >nul
