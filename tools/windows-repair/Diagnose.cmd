@echo off
setlocal
title PM Design DSH Plugin Diagnosis
"%~dp0PMDesign-DSH-Repair.exe" --diagnose
if errorlevel 1 pause
endlocal
