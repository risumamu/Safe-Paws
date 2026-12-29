# Registers a Windows Scheduled Task so SafePaws auto-starts on logon
# and restarts automatically if either server stops.
param(
    [switch]$Uninstall
)

$TaskName = "SafePaws-AlwaysOn"
$ScriptPath = (Resolve-Path (Join-Path $PSScriptRoot "ensure-safepaws-running.ps1")).Path

if ($Uninstall) {
    Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false -ErrorAction SilentlyContinue
    Write-Host "Removed scheduled task '$TaskName'."
    exit 0
}

$Action = New-ScheduledTaskAction `
    -Execute "powershell.exe" `
    -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$ScriptPath`" -Loop -IntervalSeconds 20"

$Trigger = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME

$Settings = New-ScheduledTaskSettingsSet `
    -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries `
    -StartWhenAvailable `
    -RestartCount 3 `
    -RestartInterval (New-TimeSpan -Minutes 1) `
    -ExecutionTimeLimit (New-TimeSpan -Seconds 0)

Register-ScheduledTask `
    -TaskName $TaskName `
    -Action $Action `
    -Trigger $Trigger `
    -Settings $Settings `
    -Description "Keeps SafePaws AI (FastAPI 8000 + Expo 8081) running automatically." `
    -Force | Out-Null

Start-ScheduledTask -TaskName $TaskName
Write-Host "Installed and started scheduled task '$TaskName'."
Write-Host "To remove later, run: powershell -File scripts\install-autostart.ps1 -Uninstall"
