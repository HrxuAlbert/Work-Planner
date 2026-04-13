# Engineering Decisions

## Architecture

### Electron + React + Vite
Chosen for: native desktop experience, local-first storage, full access to filesystem/environment variables, and the ability to package as a `.app`/`.dmg`. Vite provides fast HMR during development, and `vite-plugin-electron` handles the Electron integration cleanly.

### better-sqlite3 over Prisma/TypeORM
SQLite via `better-sqlite3` provides synchronous, zero-configuration local storage. It's fast, reliable, and avoids the complexity of async ORMs for a single-user desktop app. WAL mode is enabled for better concurrent read performance.

### Zustand over Redux/MobX
Zustand offers minimal boilerplate with TypeScript support. For a desktop app with moderate state complexity, it's the right balance of power and simplicity. The store is a single file with clear action boundaries.

### No React Router
Since this is a single-window desktop app with a sidebar navigation pattern, a simple page state in Zustand (`currentPage`) is more appropriate than client-side routing. No URL-based navigation needed.

## AI Integration

### Dual Provider Support
The AI service abstraction supports both OpenAI-compatible APIs and Ollama with a unified interface. This allows users to choose between cloud (more capable) and local (more private) AI.

### Graceful Degradation
All AI features have fallback implementations. If AI is unavailable or fails, the app uses basic parsing (line splitting), generic decomposition templates, and simple bullet-point summaries. The app is fully functional without AI.

### Environment Variable Detection
`OPENAI_API_KEY` is read from `process.env` in the main process (where it's available). The settings UI shows detection status. Manual key entry takes priority over environment variables for explicit user control.

## Scheduling Engine

### Score-based Deterministic Scheduler
Tasks are scored by: overdue status, days until deadline, priority level, current status, and recurrence. This produces a deterministic, predictable plan that users can understand and trust. AI can optionally enhance but never replaces this core logic.

### Energy-aware Capacity Planning
Deep work and shallow work are tracked separately against configurable daily limits. This prevents the planner from scheduling 8 hours of deep work, which isn't realistic.

## Security

### Electron Security
- `contextIsolation: true` — renderer cannot access Node.js APIs
- `nodeIntegration: false` — standard security practice
- Preload script exposes only whitelisted IPC methods
- API keys stored locally in SQLite (not encrypted for MVP, but never transmitted except to the configured API)

## Data Model

### JSON in SQLite
Arrays (tags, dependencyIds) are stored as JSON strings in SQLite. This avoids junction tables for simple array fields while keeping queries straightforward. Deserialization happens in the IPC layer.

### Recurrence via Cloning
When a recurring task is marked done, a new task instance is created with the next due date. This keeps the task history clean and allows each instance to be edited independently.

## UI/UX

### Calm Neutral Palette
The color system uses soft grays (#FAFAFA, #F5F5F5, #EEEEEE) with a muted blue accent (#4A6FA5). This reduces visual noise for a tool meant to reduce cognitive burden.

### Drawer-based Detail View
Task details open in a right-side drawer overlay rather than a new page. This keeps context (the list you were looking at) visible while editing.

## Future Improvements

- Drag-and-drop reordering in planner
- Markdown support in task descriptions
- Export data as JSON/CSV
- Keyboard shortcuts system
- Notification system for deadlines
- Time tracking integration
- Cloud sync (optional, opt-in)
- Plugin system for custom task types
