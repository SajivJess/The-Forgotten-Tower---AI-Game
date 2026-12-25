# 🏰 The Forgotten Tower — AI Text Adventure Game

[![Node.js](https://img.shields.io/badge/Node.js-18%2B%20(Zero%20Deps)-339933?style=flat&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Python](https://img.shields.io/badge/Python-Streamlit%20UI-3776AB?style=flat&logo=python&logoColor=white)](https://streamlit.io/)
[![Architecture](https://img.shields.io/badge/Architecture-Modular%20ES%20Modules-7B61FF?style=flat)](src/index.js)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

A retro 1980s-style interactive fiction game engine featuring natural-language command parsing, an adaptive **AI Game Master**, and dual **Terminal CLI** + **Streamlit Web Terminal** interfaces.

---

## 📑 Table of Contents

- [Project Description](#-project-description)
- [Innovation & Key Highlights](#-innovation--key-highlights)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [Gameplay Commands](#-gameplay-commands)

- [Contributing & License](#-contributing--license)

---

## 📜 Purpose & What Problem Does It Solve?

**The Forgotten Tower** recreates the classic Zork-era text adventure experience with modern software architecture. Players explore a haunted forest, ancient ruins, and a locked tower to speak with NPCs, solve multi-step item puzzles, unlock sealed chambers, and recover the **Crystal of Eternity**.

The core engine runs natively in **pure Node.js ES modules with zero external npm dependencies**, cleanly separated into a natural-language parser, deterministic rule engine, state manager, terminal renderer, and behavioral AI Game Master. An optional **Python Streamlit** interface (`streamlit_app.py`) adds a retro green-phosphor web terminal UI.

---

## 💡 Innovation & Key Highlights

- **Behavioral AI Game Master (`src/ai/GameMaster.js`)**: Observes command history (sliding window of 50 actions), room dwell times, exploration paths, and per-location failure counts to classify player style (`explorer`, `rusher`, or `methodical`) and deliver cooldown-gated, progressive contextual hints when frustration is detected.
- **Zero-Dependency NLP Command Parser (`src/parser/CommandParser.js`)**: Supports multi-word commands, directional aliases (`n`/`north`, `s`/`south`, etc.), verb synonyms, filler-word stripping, and context-aware target extraction without external NLP libraries.
- **Clean 4-Layer Separation of Concerns**: Decouples `CommandParser` → `GameEngine` → `GameMaster` → `GameInterface` backed by data-driven world definitions in `data/world.json`.
- **Dual Play Modes**: Play directly in your terminal via `node src/index.js` or launch a CRT-styled browser interface via `streamlit run streamlit_app.py`.

---

## ✨ Features

- **Natural-Language Command System**: Supports `MOVE`, `EXAMINE`, `TAKE`, `DROP`, `USE`, `TALK`, `INVENTORY`, `HELP`, `STATS`, and `QUIT`.
- **Data-Driven World (`data/world.json`)**: Interconnected locations (`forest_entrance`, `dark_path`, `clearing`, `ruins`, `tower_exterior`, library, `secret_chamber`), collectible items (`stick`, `rusty_key`, `silver_amulet`, `magic_crystal`), locked-room progression, and NPC interactions (`hermit`).
- **Live Player Analytics**: Run `stats` at any time to review play style classification, failed attempts, rooms explored, and adaptive difficulty state.
- **Retro CRT Web Interface (`streamlit_app.py`)**: Matrix-green terminal styling, live inventory badges, command history log, and Node-bridge helper (`execute_node_command`).

---

## 🛠 Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Core Game Engine** | Node.js `18+` (ES Modules, zero npm dependencies) | Command parser, rule engine, world state & AI Game Master |
| **Terminal UI** | Node.js `readline` (`src/interface/GameInterface.js`) | Interactive CLI prompt, welcome banner & stats output |
| **Web Terminal UI** | Python + Streamlit (`>=1.28.0`) | Retro CRT browser interface & session state management |
| **World Data** | JSON (`data/world.json`) | Rooms, exits, items, puzzle unlocks & NPC dialogue |
| **Design Docs** | Kiro Steering Specs (`.kiro/steering/`) | Product, structure & technical architecture specs |

---

## 📂 Project Structure

```text
Text Adventure Terminal/
├── src/
│   ├── index.js                    # Main Node.js game loop & victory/quit handlers
│   ├── ai/
│   │   └── GameMaster.js           # Player behavior analytics & adaptive hint engine
│   ├── engine/
│   │   ├── GameEngine.js           # Action dispatcher & command execution
│   │   └── GameState.js            # Room graph, inventory, flags & item interactions
│   ├── parser/
│   │   └── CommandParser.js        # Tokenizer, verb/direction synonyms & target extraction
│   └── interface/
│       └── GameInterface.js        # Terminal formatting, banners & readline I/O
├── data/
│   └── world.json                  # "The Forgotten Tower" rooms, items, locks & NPCs
├── Screenshots/                    # Development & terminal gameplay screenshots
├── .kiro/steering/                 # Architecture & steering documentation
├── streamlit_app.py                # Retro Streamlit web UI
├── requirements.txt                # Python dependency (streamlit>=1.28.0)
├── package.json                    # Node.js scripts (start, dev, test, ui)
├── CONTRIBUTING.md                 # Contribution guidelines
├── LICENSE                         # MIT License
└── .gitignore
```

---

## 🚀 Getting Started

### Option 1: Play in Terminal (Node.js — Zero Dependencies)

Requires **Node.js 18+**:

```bash
git clone https://github.com/SajivJess/The-Forgotten-Tower---AI-Game.git
cd The-Forgotten-Tower---AI-Game
npm test
npm start
```

### Option 2: Play via Streamlit Web UI

Requires **Python 3.8+** (and Node.js 18+ for Node engine commands):

```bash
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
streamlit run streamlit_app.py
```

---

## 🧭 Step-by-Step How to Use

1. **Launch either interface** (`npm start` in your terminal, or `streamlit run streamlit_app.py` for the retro CRT web terminal).
2. **Explore & examine rooms**: Start at the Forest Entrance (`look`, `examine`), follow directions (`north`, `east`, `south`, `west`, `up`, `down`), and pick up useful artifacts (`take rusty key`).
3. **Solve puzzles & speak to NPCs**: Inspect hints around rooms, talk to the hermit (`talk hermit`), and unlock sealed areas (`use rusty key`).
4. **Track AI Game Master feedback**: Run `stats` in the terminal UI at any time to see your inferred play style (`explorer`, `rusher`, or `methodical`), rooms explored, and adaptive difficulty metrics.
5. **Claim the Crystal of Eternity**: Reach the secret chamber and collect `magic crystal` to trigger the victory ending.

---

## 🔐 Environment Variables

No API keys or `.env` variables are required—the AI Game Master runs deterministically on local behavioral heuristics with zero external API calls.

---

## 🎮 Gameplay Commands

| Command | Examples | Description |
| :--- | :--- | :--- |
| **Move** | `go north`, `n`, `east` | Travel between connected locations |
| **Examine** | `look`, `examine pedestal` | Inspect current room, items, or landmarks |
| **Inventory** | `take key`, `drop stick`, `inventory` | Pick up, drop, and list carried items |
| **Interact** | `use rusty key`, `talk hermit` | Unlock doors, solve puzzles, and talk to NPCs |
| **Meta** | `stats`, `help`, `quit` | View AI Game Master analytics, help, or exit |

---

## 🤝 Contributing & 📄 License

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

This project is licensed under the **MIT License** — see [LICENSE](LICENSE) for details.
