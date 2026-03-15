import Store from 'electron-store'

const store = new Store()

export function registerClaudeHandlers(ipcMain) {
  ipcMain.handle('claude:pseudocode', async (_, { protocol }) => {
    const apiKey = store.get('anthropicApiKey')
    if (!apiKey) throw new Error('No API key configured.')

    const system = `You convert Opentrons Python protocols into plain-English step-by-step instructions that a bench scientist (non-programmer) can read and verify.

Rules:
- Use simple lab language: "pipette", "transfer", "aspirate", "dispense", "mix", "pick up tip", "drop tip"
- Reference labware by slot number and human name (e.g. "96-well plate in Slot 2")
- Show volumes in µL
- Number each step
- Group repetitive operations (e.g. "For each of the 96 wells:" instead of listing all)
- If there is a PLATE_MAP, summarize it (e.g. "Transfer volumes from the plate map (96 wells, 10–50 µL each)")
- Keep it concise but complete — a scientist should be able to follow along while watching the robot
- Do NOT include any Python code, variable names, or programming jargon
- Use bullet points for sub-steps within a numbered step`

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-5',
        max_tokens: 1500,
        system,
        messages: [
          { role: 'user', content: `Convert this Opentrons protocol to plain-English steps:\n\n${protocol}` }
        ],
      })
    })

    if (!res.ok) {
      const text = await res.text()
      throw new Error(`Claude API error: ${res.status} — ${text}`)
    }

    const data = await res.json()
    return data.content?.[0]?.text || 'Could not generate summary.'
  })

  ipcMain.handle('claude:message', async (_, { system, messages, max_tokens = 2000 }) => {
    const apiKey = store.get('anthropicApiKey')
    if (!apiKey) throw new Error('No API key configured. Open Settings to add your Anthropic API key.')

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-5',
        max_tokens,
        system,
        messages,
      })
    })

    if (!res.ok) {
      const text = await res.text()
      if (res.status === 401) throw new Error('Invalid API key. Check your Anthropic API key in Settings.')
      if (res.status === 429) throw new Error('Rate limited. Wait a moment and try again.')
      throw new Error(`Claude API error: ${res.status} — ${text}`)
    }

    return res.json()
  })
}
