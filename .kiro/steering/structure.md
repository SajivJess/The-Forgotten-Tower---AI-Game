# Project Structure

## Directory Organization

```
retro-text-adventure/
├── src/                          # All source code
│   ├── parser/                   # Command parsing layer
│   │   └── CommandParser.js      # Natural language → structured commands
│   ├── engine/                   # Game logic layer
│   │   ├── GameState.js          # State management
│   │   └── GameEngine.js         # Core game mechanics
│   ├── ai/                       # AI Game Master layer
│   │   └── GameMaster.js         # Behavior tracking & adaptation
│   ├── interface/                # User interface layer
│   │   └── GameInterface.js      # I/O and display formatting
│   └── index.js                  # Main entry point & coordinator
├── data/                         # Game content
│   └── world.json                # World definition (rooms, items, NPCs)
├── .kiro/                        # Kiro configuration
│   └── steering/                 # AI assistant guidance
└── *.md                          # Documentation files
```

## Layer Responsibilities

### Parser Layer
- Converts natural language input to structured command objects
- Handles synonyms, direction shortcuts, filler word removal
- Context-aware parsing based on current room and inventory

### Engine Layer
- **GameState.js**: Manages player state, room state, inventory, flags
- **GameEngine.js**: Executes commands, validates actions, enforces rules
- Handles room navigation, item interactions, NPC dialogue

### AI Layer
- Tracks player behavior patterns and command history
- Classifies play style (methodical, rusher, explorer)
- Provides dynamic hints and difficulty suggestions
- Non-intrusive observation pattern

### Interface Layer
- Handles readline I/O
- Formats output with ANSI colors and box drawing
- Displays welcome screens, statistics, victory/game over messages

## File Naming Conventions

- **PascalCase** for class files (e.g., `CommandParser.js`, `GameEngine.js`)
- **camelCase** for data files (e.g., `world.json`)
- **lowercase with hyphens** for documentation (e.g., `quick-reference.md`)

## Import/Export Pattern

- Each file exports a single class as named export
- Main coordinator (`index.js`) imports and orchestrates all components
- No circular dependencies between layers

## Data Flow

```
User Input → Parser → Engine → AI Game Master → Interface → User Output
```

Each layer is independent and can be modified without affecting others.
