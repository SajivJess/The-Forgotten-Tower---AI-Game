# Technical Stack

## Core Technology

- **Runtime**: Node.js 18+ (ES Modules)
- **Language**: JavaScript (ES6+)
- **Dependencies**: None (pure Node.js)

## Project Configuration

- **Module System**: ES Modules (`"type": "module"` in package.json)
- **File Extensions**: `.js` for all source files
- **Import Style**: Named exports with ES6 import/export syntax

## Common Commands

```bash
# Start the game
npm start

# Development mode with auto-reload
npm run dev

# Run tests (if implemented)
npm test
```

## Architecture Layers

1. **Parser Layer** (`src/parser/`) - Natural language to structured commands
2. **Engine Layer** (`src/engine/`) - Game logic and state management
3. **AI Layer** (`src/ai/`) - Behavior tracking and adaptive features
4. **Interface Layer** (`src/interface/`) - User I/O and display formatting

## Data Format

- **World Definition**: JSON format (`data/world.json`)
- **Structure**: Rooms, items, NPCs with properties and relationships
- **State Management**: In-memory game state (no persistence)

## Code Style

- **JSDoc comments** for all classes and public methods
- **Descriptive variable names** (no abbreviations unless standard)
- **ES6+ features**: Classes, arrow functions, destructuring, template literals
- **Error handling**: Try-catch blocks with graceful degradation
- **Pure functions** where possible for testability
