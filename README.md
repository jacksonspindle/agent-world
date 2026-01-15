# Agent World

A macOS desktop app that visualizes AI agents as 3D characters. Click an agent to open a live terminal connected to a real PTY session running Claude Code or bash.

## Features

- 3D scene with floor plane and agent avatars
- Click-to-move: click the floor to walk agents
- Click agent to open embedded terminal panel
- Real PTY terminal with full interactive support (arrow keys, tab completion, etc.)
- Spawn multiple agents with independent terminals
- Status labels above each agent (Idle / Running / Error)

## Prerequisites

1. **Rust** (1.70+)
   ```bash
   curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
   ```

2. **Node.js** (18+)
   ```bash
   brew install node
   ```

3. **Tauri CLI v2**
   ```bash
   cargo install tauri-cli --version "^2.0.0"
   ```

4. **Xcode Command Line Tools** (for macOS builds)
   ```bash
   xcode-select --install
   ```

5. **Claude CLI** (optional - falls back to bash if not installed)
   ```bash
   npm install -g @anthropic-ai/claude-code
   ```

## Development

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run in development mode:
   ```bash
   npm run tauri dev
   ```

   This starts:
   - Vite dev server on http://localhost:1420
   - Tauri app with hot reload

## Build for Production

```bash
npm run tauri build
```

The built app will be in `src-tauri/target/release/bundle/`.

## Project Structure

```
myAgents/
├── src/                      # Frontend (React + TypeScript)
│   ├── components/
│   │   ├── Scene.tsx         # R3F canvas with floor and avatars
│   │   ├── Avatar.tsx        # 3D agent with click-to-move
│   │   ├── AgentPanel.tsx    # Side panel with terminal
│   │   └── Terminal.tsx      # xterm.js integration
│   ├── stores/
│   │   └── agentStore.ts     # Zustand state management
│   ├── lib/
│   │   └── uuid.ts           # UUID helper
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── src-tauri/                # Backend (Rust + Tauri v2)
│   ├── src/
│   │   ├── main.rs           # Entry point
│   │   ├── lib.rs            # Tauri commands
│   │   ├── pty_session.rs    # PTY management
│   │   └── agent_manager.rs  # Multi-agent session manager
│   ├── capabilities/
│   │   └── default.json      # Tauri v2 permissions
│   ├── Cargo.toml
│   └── tauri.conf.json
├── package.json
├── vite.config.ts
└── README.md
```

## Architecture

### Frontend → Backend Communication

- **`pty_create(shellCommand?, cwd?)`** → returns `agentId`
- **`pty_write(agentId, data)`** → sends keystrokes to PTY
- **`pty_resize(agentId, rows, cols)`** → resizes terminal
- **`pty_destroy(agentId)`** → kills PTY session

### Backend → Frontend Events

- **`pty://output/{agentId}`** → streams PTY output
- **`pty://exit/{agentId}`** → signals session ended

### PTY Implementation

Uses `portable-pty` crate for real pseudo-terminal support:
- Full interactive shell (not just stdio pipes)
- Arrow keys, history, tab completion work correctly
- Proper TERM environment (xterm-256color)
- Window resize support

## Controls

| Action | Effect |
|--------|--------|
| Click floor | Move selected agent to that point |
| Click agent | Select agent and open terminal |
| Drag | Rotate camera |
| Scroll | Zoom in/out |
| Spawn Agent button | Create new agent with fresh terminal |

## MVP Checklist

- [x] 3D floor plane with grid
- [x] Avatar that walks to clicked point
- [x] Click avatar to open terminal panel
- [x] Real PTY session (not just stdio)
- [x] Arrow keys and interactive input work
- [x] Auto-detect claude CLI, fallback to bash
- [x] Spawn multiple agents
- [x] Status labels above avatars
- [x] Clean PTY sessions on app close

## Troubleshooting

**Terminal shows "[Session ended]" immediately:**
- Check if the shell command exists (`which claude` or `which bash`)
- Check Rust logs for PTY errors

**Build fails with Tauri errors:**
- Ensure you have Tauri CLI v2: `cargo tauri --version` should show 2.x
- Run `cargo update` in src-tauri/

**xterm.js not rendering:**
- Ensure `@xterm/xterm` CSS is imported in Terminal.tsx

## License

MIT
