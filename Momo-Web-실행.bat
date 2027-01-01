@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================================
echo   Momo Web v4.3 · PC 웹 서비스 서버 시작
echo ============================================================
echo   - 이 PC 브라우저 접속 : http://localhost:10000
echo   - 다른 PC / 모바일 접속: 아래 표시되는 https://IP주소:10000
echo   - 크롬 확장 패키지 받기: http://localhost:10000/download/momo-web-ai-bridge.zip
echo   - 이 창을 닫으면 웹 서비스가 종료됩니다.
echo ============================================================
start "" cmd /c "timeout /t 1 /nobreak >nul & start http://localhost:10000"
"D:\workspace\.tools\node\node.exe" server.mjs
pause
