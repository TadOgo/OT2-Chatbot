# OT-2 Chatbot Protocol Builder

A desktop application that lets bench scientists generate, validate, and run Opentrons OT-2 protocols using natural language. No Python knowledge required.

Built with Electron, React, and Claude (Anthropic API).

## Features

- **Natural Language Protocol Generation** - Describe your experiment in plain English; Claude generates valid OT-2 Python protocols
- **Visual Deck Configuration** - Drag-and-drop labware onto an interactive OT-2 deck layout
- **CSV Worklist Upload** - Import plate maps or worklists from CSV files with raw, grid, and table views
- **Protocol Validation** - Validate generated protocols against the Opentrons simulator before running
- **Plain-English Review** - See a side-by-side view of what the robot will do in plain English alongside the Python code
- **Run Settings** - Configure aspirate/dispense heights, air gaps, and filtered tip compensation before code generation
- **Live Robot Control** - Upload, run, pause, resume, and abort protocols on a connected OT-2
- **Simulation Mode** - Test the full workflow without a physical robot

## Prerequisites

- [Node.js](https://nodejs.org/) (v18+)
- [Python](https://www.python.org/) (3.10+)
- Opentrons Python package: `pip install opentrons`
- An [Anthropic API key](https://console.anthropic.com/)

## Setup

```bash
# Clone the repository
git clone https://github.com/TadOgo/OT2-Chatbot.git
cd OT2-Chatbot

# Install dependencies
npm install

# Start the app in development mode
npm run dev
```

On first launch, open **Settings** and enter your Anthropic API key and robot IP address.

## Usage

1. **Configure the deck** - Select labware from the sidebar and place it on deck slots
2. **Choose pipettes** - Set left and right mount pipettes
3. **Upload a worklist** (optional) - Drop a CSV file with well positions and volumes
4. **Describe your experiment** - Type what you want the robot to do in the chat
5. **Review the protocol** - Check the generated code and plain-English steps
6. **Validate and run** - Validate against the simulator, then upload to the robot

## Robot Connection

Connect to your OT-2 over the local network. Find the robot's IP address in the Opentrons desktop app, then enter it in Settings. Make sure your computer and the robot are on the same network.

## Tech Stack

- **Frontend**: React + Vite
- **Desktop**: Electron
- **AI**: Claude (Anthropic API)
- **Robot API**: Opentrons HTTP API v2
- **Validation**: opentrons_simulate (Python)

## License

MIT
