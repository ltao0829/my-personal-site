@echo off
chcp 65001 > nul
cd /d "%~dp0"
echo ===================================================
echo   正在从 Obsidian 同步并发布文章到 Mazi 个人主页
echo ===================================================
node scripts/publish_obsidian.mjs %*
echo.
pause
