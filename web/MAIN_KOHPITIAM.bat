@echo off
cd /d "%~dp0"
title KOHPITIAM: The Business Analyst Tycoon
echo ======================================================
echo   Menjalankan Server Lokal KOHPITIAM (SQLite API) di Port 8080...
echo   Buka browser di: http://localhost:8080
echo   (Tutup jendela ini jika sudah selesai bermain)
echo ======================================================
start "" http://localhost:8080
python server.py
pause
