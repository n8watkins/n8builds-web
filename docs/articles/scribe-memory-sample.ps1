# Read-only sampler: every 2 s for 5 minutes, total private working set and private bytes of Scribe's process tree.
$end = (Get-Date).AddMinutes(5)
$out = 'C:\Users\natha\AppData\Local\agent-scratch\scribe-measure\samples.csv'
"time,ws_mb,private_mb,engine_ws_mb,webview_ws_mb,cpu_pct" | Set-Content $out
$cores = [Environment]::ProcessorCount
while ((Get-Date) -lt $end) {
  $all = Get-CimInstance Win32_Process
  $root = $all | Where-Object { $_.ExecutablePath -eq 'C:\Users\natha\AppData\Local\Scribe\Scribe.exe' } | Select-Object -First 1
  if ($root) {
    $ids = New-Object System.Collections.Generic.List[int]; $ids.Add([int]$root.ProcessId)
    $i = 0
    while ($i -lt $ids.Count) { $all | Where-Object { $_.ParentProcessId -eq $ids[$i] } | ForEach-Object { $ids.Add([int]$_.ProcessId) }; $i++ }
    $perf = Get-CimInstance Win32_PerfFormattedData_PerfProc_Process | Where-Object { $ids -contains $_.IDProcess }
    $ws = ($perf | Measure-Object WorkingSetPrivate -Sum).Sum
    $pb = ($perf | Measure-Object PrivateBytes -Sum).Sum
    $cpu = ($perf | Measure-Object PercentProcessorTime -Sum).Sum / $cores
    $eng = ($perf | Where-Object { $_.Name -match 'whisper|parakeet' } | Measure-Object WorkingSetPrivate -Sum).Sum
    $wv = ($perf | Where-Object { $_.Name -match 'msedgewebview2' } | Measure-Object WorkingSetPrivate -Sum).Sum
    "{0},{1:F1},{2:F1},{3:F1},{4:F1},{5:F2}" -f (Get-Date -Format 'HH:mm:ss'), ($ws/1MB), ($pb/1MB), ($eng/1MB), ($wv/1MB), $cpu | Add-Content $out
  }
  Start-Sleep -Seconds 2
}
"done" | Add-Content $out
