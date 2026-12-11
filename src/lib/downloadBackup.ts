import { exportData } from '../db/backup'

/** Export all trips as a JSON file and hand it to the browser's download. */
export async function downloadBackup(): Promise<void> {
  const { filename, blob } = await exportData()
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), { href: url, download: filename })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
