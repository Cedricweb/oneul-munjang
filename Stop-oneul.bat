@echo off
rem ============================================================
rem  Oneul Munjang launcher - STOP
rem
rem  What this file does, in plain text you can read:
rem    1. Asks the launcher at http://127.0.0.1:8765/ whether
rem       it is running.
rem    2. If yes, tells it to stop and shows a confirmation.
rem    3. If not, shows a pop-up saying it is not running.
rem    4. This window then closes itself.
rem
rem  There is NO encoded or hidden code here. The PowerShell
rem  commands below are the whole program, written out in full.
rem ============================================================

cd /d "%~dp0"

rem Start PowerShell minimized with the readable commands below.
rem "start /min" + "-WindowStyle Hidden" only means: no console
rem window stays on your screen. The commands themselves are
rem fully visible right here in this file.
start "Stop Oneul Munjang launcher" /min powershell.exe -NoProfile -WindowStyle Hidden -Command ^
  "$url = 'http://127.0.0.1:8765/';" ^
  "Add-Type -AssemblyName System.Windows.Forms;" ^
  "$ping = '';" ^
  "try {" ^
  "  $ping = (Invoke-WebRequest ($url + '__oneul_ping') -UseBasicParsing -TimeoutSec 2).Content" ^
  "} catch { }" ^
  "if ($ping -eq 'oneul-ok') {" ^
  "  try { Invoke-WebRequest ($url + '__oneul_stop') -UseBasicParsing -TimeoutSec 3 | Out-Null } catch { };" ^
  "  $message = 'Launcher stopped.'" ^
  "} else {" ^
  "  $message = 'Launcher is not running.'" ^
  "};" ^
  "[Windows.Forms.MessageBox]::Show($message, 'Oneul Munjang') | Out-Null"

rem Done; this window closes.
exit
