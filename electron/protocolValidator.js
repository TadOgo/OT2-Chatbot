import { exec } from 'child_process'
import { writeFile, unlink } from 'fs/promises'
import path from 'path'
import os from 'os'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const wrapperScript = path.join(__dirname, 'ot_simulate_wrapper.py')

export function registerValidatorHandlers(ipcMain) {
  ipcMain.handle('protocol:validate', async (_, code) => {
    // Write protocol to a temp file, run opentrons_simulate, return output
    const tmpFile = path.join(os.tmpdir(), `ot2_validate_${Date.now()}.py`)

    try {
      await writeFile(tmpFile, code, 'utf-8')

      const result = await new Promise((resolve, reject) => {
        exec(
          `python "${wrapperScript}" "${tmpFile}"`,
          { timeout: 30000 },
          (error, stdout, stderr) => {
            if (error) {
              // opentrons_simulate returns non-zero on protocol errors
              resolve({
                valid: false,
                output: stderr || stdout || error.message,
                exitCode: error.code,
              })
            } else {
              resolve({
                valid: true,
                output: stdout,
              })
            }
          }
        )
      })

      return result
    } catch (err) {
      return {
        valid: false,
        output: `Validation failed: ${err.message}. Make sure Python and the opentrons package are installed (pip install opentrons).`,
      }
    } finally {
      // Clean up temp file
      try { await unlink(tmpFile) } catch {}
    }
  })

  // Check if opentrons_simulate is available
  ipcMain.handle('protocol:checkSimulator', async () => {
    return new Promise((resolve) => {
      exec(`python "${wrapperScript}" --version`, { timeout: 10000 }, (error, stdout) => {
        if (error) {
          resolve({ available: false, message: 'opentrons package not found. Install with: pip install opentrons' })
        } else {
          resolve({ available: true, version: stdout.trim() })
        }
      })
    })
  })
}
