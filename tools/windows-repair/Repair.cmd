@echo off
setlocal
title PM Design DSH Plugin Repair
"%~dp0PMDesign-DSH-Repair.exe"
if errorlevel 1 (
 echo.
 echo Repair failed or Windows policy blocked the script. No security settings were changed.
 pause
)
endlocal
