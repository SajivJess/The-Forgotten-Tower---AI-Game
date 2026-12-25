# Contributing to The Forgotten Tower

Thank you for your interest in contributing to **The Forgotten Tower**!

## Development Setup

1. Fork and clone the repository:
   ```bash
   git clone https://github.com/SajivJess/The-Forgotten-Tower---AI-Game.git
   cd The-Forgotten-Tower---AI-Game
   ```
2. Check Node.js (`18+`) and run the test suite:
   ```bash
   npm test
   ```
3. Play in the terminal:
   ```bash
   npm start
   ```
4. *(Optional)* Set up the Streamlit web interface:
   ```bash
   python -m venv .venv
   # Windows PowerShell: .venv\Scripts\Activate.ps1
   # macOS/Linux: source .venv/bin/activate
   pip install -r requirements.txt
   streamlit run streamlit_app.py
   ```

## Guidelines

- Keep pull requests focused and concise.
- Preserve zero external npm dependencies for the core Node.js engine (`src/`).
- Update or add tests in `src/**/*.test.js` when modifying parser, engine, or AI Game Master logic.
- Never commit secrets, temporary scripts (`temp_command.mjs`), or environment files.

## License

By contributing, you agree that your contributions will be licensed under the MIT License (see [LICENSE](LICENSE)).
