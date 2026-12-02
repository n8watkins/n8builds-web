import LogRowView from '@/components/log/LogRowView'
import type { LogEntry } from '@/lib/build-log'
import { toLogRow } from '@/lib/log-row'

// One compact row of the build log, from its entry, on the server: each build
// page's build log (components/log/BuildPageLog.tsx). The row itself is
// LogRowView, which the homepage's strip draws from the same data
// (lib/log-row.ts), so the two read as one log.

export default function LogRow({
  entry,
  showBuild = true,
  twoLines = false,
}: {
  entry: LogEntry
  /** See LogRowView: name the build and open its part of the full log, or open the entry itself. */
  showBuild?: boolean
  /** See LogRowView: exactly two lines under the mono line. */
  twoLines?: boolean
}) {
  return <LogRowView row={toLogRow(entry, showBuild)} showBuild={showBuild} twoLines={twoLines} />
}
