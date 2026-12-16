$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Write-Host "Starting DisasterRelief Backend (http://127.0.0.1:8000) and Frontend (http://localhost:5173)..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd `"$root\backend`"; .\venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd `"$root\frontend`"; npm.cmd run dev"
