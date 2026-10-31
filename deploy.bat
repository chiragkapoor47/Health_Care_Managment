@echo off
title AegisHealth Docker Deployment
powershell -ExecutionPolicy Bypass -File "%~dp0deploy.ps1"
pause
