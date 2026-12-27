@echo off
rem ============================================================
rem  Oneul Munjang launcher - START
rem
rem  What this file does, in plain text you can read:
rem    1. Checks whether the launcher is already running.
rem       If yes, it just opens the app in your browser.
rem    2. If not, it starts a tiny web server that serves ONLY
rem       korean_sentence_builder_rebuilt.html from this folder,
rem       ONLY on http://127.0.0.1:8765/ (your own PC).
rem    3. Opens that address in your default browser.
rem    4. This window then closes itself. The server keeps
rem       running in the background until you run Stop-oneul.bat
rem       or restart your PC.
rem
rem  There is NO encoded or hidden code here. The PowerShell
rem  commands below are the whole program, written out in full.
rem  Nothing is downloaded, nothing is sent anywhere, no admin
rem  rights, no autostart.
rem ============================================================

cd /d "%~dp0"

if not exist "korean_sentence_builder_rebuilt.html" (
    echo ERROR: korean_sentence_builder_rebuilt.html is not in this folder.
    echo Keep Start-oneul.bat in the same folder as the app file.
    pause
    exit /b 1
)

rem Start PowerShell minimized with the readable commands below.
rem "start /min" + "-WindowStyle Hidden" only means: no console
rem window stays on your screen. The commands themselves are
rem fully visible right here in this file.
start "Oneul Munjang launcher" /min powershell.exe -NoProfile -WindowStyle Hidden -Command ^
  "$url = 'http://127.0.0.1:8765/';" ^
  "try {" ^
  "  $ping = (Invoke-WebRequest ($url + '__oneul_ping') -UseBasicParsing -TimeoutSec 1).Content;" ^
  "  if ($ping -eq 'oneul-ok') { Start-Process $url; exit }" ^
  "} catch { }" ^
  "$appFile = Join-Path (Get-Location) 'korean_sentence_builder_rebuilt.html';" ^
  "$listener = New-Object Net.HttpListener;" ^
  "$listener.Prefixes.Add($url);" ^
  "try { $listener.Start() }" ^
  "catch {" ^
  "  Add-Type -AssemblyName System.Windows.Forms;" ^
  "  [Windows.Forms.MessageBox]::Show('Port 8765 is busy. Close the old launcher, then try again.', 'Oneul Munjang') | Out-Null;" ^
  "  exit" ^
  "}" ^
  "Start-Process $url;" ^
  "$stopRequested = $false;" ^
  "while ($listener.IsListening -and -not $stopRequested) {" ^
  "  $context = $listener.GetContext();" ^
  "  $path = $context.Request.Url.AbsolutePath;" ^
  "  $response = $context.Response;" ^
  "  try {" ^
  "    if ($path -eq '/__oneul_ping') {" ^
  "      $bytes = [Text.Encoding]::UTF8.GetBytes('oneul-ok');" ^
  "      $response.ContentType = 'text/plain'" ^
  "    } elseif ($path -eq '/__oneul_stop') {" ^
  "      $bytes = [Text.Encoding]::UTF8.GetBytes('stopping');" ^
  "      $stopRequested = $true" ^
  "    } elseif ($path -eq '/' -or $path -eq '/index.html') {" ^
  "      $bytes = [IO.File]::ReadAllBytes($appFile);" ^
  "      $response.ContentType = 'text/html; charset=utf-8';" ^
  "      $response.Headers.Add('Cache-Control', 'no-store')" ^
  "    } elseif ($path -eq '/favicon.ico') {" ^
  "      $response.StatusCode = 204; $bytes = @()" ^
  "    } else {" ^
  "      $response.StatusCode = 404; $bytes = @()" ^
  "    };" ^
  "    if ($bytes.Length -gt 0) {" ^
  "      $response.ContentLength64 = $bytes.Length;" ^
  "      $response.OutputStream.Write($bytes, 0, $bytes.Length)" ^
  "    }" ^
  "  } catch { }" ^
  "  finally { try { $response.OutputStream.Close() } catch { } }" ^
  "};" ^
  "$listener.Stop();" ^
  "$listener.Close()"

rem The server now runs in the background; this window closes.
exit
