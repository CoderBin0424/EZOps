@echo off
setlocal
set /p "EZOPS_NODE_VERSION="<"%~dp0.nvmrc"
set "EZOPS_NVM_ROOT=%NVM_HOME%"
if not defined EZOPS_NVM_ROOT set "EZOPS_NVM_ROOT=%APPDATA%\nvm"
set "EZOPS_NODE_DIR=%EZOPS_NVM_ROOT%\v%EZOPS_NODE_VERSION%"

if not exist "%EZOPS_NODE_DIR%\node.exe" (
  echo Node.js %EZOPS_NODE_VERSION% is not installed in "%EZOPS_NODE_DIR%".
  echo Install it with: nvm install %EZOPS_NODE_VERSION%
  exit /b 1
)
if not exist "%EZOPS_NODE_DIR%\node_modules\npm\bin\npm-cli.js" (
  echo npm is missing from "%EZOPS_NODE_DIR%".
  exit /b 1
)

set "PATH=%EZOPS_NODE_DIR%;%PATH%"
pushd "%~dp0backend"
if errorlevel 1 exit /b 1
echo [EZOps] Using Node.js %EZOPS_NODE_VERSION%
if "%~1"=="" (
  "%EZOPS_NODE_DIR%\node.exe" "%EZOPS_NODE_DIR%\node_modules\npm\bin\npm-cli.js" run dev
) else (
  "%EZOPS_NODE_DIR%\node.exe" "%EZOPS_NODE_DIR%\node_modules\npm\bin\npm-cli.js" %*
)
set "EZOPS_EXIT_CODE=%ERRORLEVEL%"
popd
exit /b %EZOPS_EXIT_CODE%

