/**
 * GameInterface - Handles user interaction and display formatting
 * Provides retro terminal-style interface
 */

import * as readline from 'readline';

export class GameInterface {
  constructor() {
    this.rl = null;
    this.outputBuffer = [];
  }

  /**
   * Initialize readline interface
   */
  initialize() {
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      prompt: '\n> '
    });

    return this.rl;
  }

  /**
   * Display welcome screen with retro ASCII art
   */
  displayWelcome(worldData) {
    const banner = `
╔════════════════════════════════════════════════════════════════╗
║                                                                ║
║   ████████╗██╗  ██╗███████╗    ███████╗ ██████╗ ██████╗       ║
║   ╚══██╔══╝██║  ██║██╔════╝    ██╔════╝██╔═══██╗██╔══██╗      ║
║      ██║   ███████║█████╗      █████╗  ██║   ██║██████╔╝      ║
║      ██║   ██╔══██║██╔══╝      ██╔══╝  ██║   ██║██╔══██╗      ║
║      ██║   ██║  ██║███████╗    ██║     ╚██████╔╝██║  ██║      ║
║      ╚═╝   ╚═╝  ╚═╝╚══════╝    ╚═╝      ╚═════╝ ╚═╝  ╚═╝      ║
║                                                                ║
║              ████████╗ ██████╗ ██╗    ██╗███████╗██████╗       ║
║              ╚══██╔══╝██╔═══██╗██║    ██║██╔════╝██╔══██╗      ║
║                 ██║   ██║   ██║██║ █╗ ██║█████╗  ██████╔╝      ║
║                 ██║   ██║   ██║██║███╗██║██╔══╝  ██╔══██╗      ║
║                 ██║   ╚██████╔╝╚███╔███╔╝███████╗██║  ██║      ║
║                 ╚═╝    ╚═════╝  ╚══╝╚══╝ ╚══════╝╚═╝  ╚═╝      ║
║                                                                ║
╚════════════════════════════════════════════════════════════════╝

                    ${worldData.title}
                    
                 A Text Adventure Game
              Powered by AI Game Master
                    
════════════════════════════════════════════════════════════════

Welcome, brave adventurer!

You are about to embark on a journey through a mysterious world
filled with puzzles, secrets, and ancient magic. Your choices
will shape your destiny.

The AI Game Master watches over your adventure, adapting to your
play style and providing guidance when needed.

Type HELP at any time to see available commands.
Type QUIT to exit the game.

════════════════════════════════════════════════════════════════
`;

    console.log(banner);
  }

  /**
   * Display game result with formatting
   */
  displayResult(result, aiEnhancement = null) {
    // Main result message
    if (result.message) {
      console.log(this.formatMessage(result.message));
    }

    // AI enhancements (hints, encouragement, etc.)
    if (aiEnhancement) {
      const formatted = this.formatAIEnhancement(aiEnhancement);
      if (formatted) {
        console.log(formatted);
      }
    }

    // Special state indicators
    if (result.state === 'moved') {
      console.log(''); // Extra spacing after room descriptions
    }
  }

  /**
   * Format message with retro styling
   */
  formatMessage(message) {
    return message;
  }

  /**
   * Format AI enhancement messages
   */
  formatAIEnhancement(enhancement) {
    const parts = [];

    if (enhancement.hint) {
      parts.push(`\n${this.colorize('💡 HINT:', 'cyan')} ${enhancement.hint}`);
    }

    if (enhancement.encouragement) {
      parts.push(`\n${this.colorize('✨', 'yellow')} ${enhancement.encouragement}`);
    }

    if (enhancement.observation) {
      parts.push(`\n${this.colorize('👁️ ', 'blue')} ${enhancement.observation}`);
    }

    if (enhancement.difficultyAdjustment) {
      parts.push(`\n${this.colorize('⚙️ ', 'magenta')} ${enhancement.difficultyAdjustment.message}`);
    }

    return parts.join('');
  }

  /**
   * Simple color wrapper (can be enhanced with chalk or similar)
   */
  colorize(text, color) {
    // Basic ANSI color codes
    const colors = {
      cyan: '\x1b[36m',
      yellow: '\x1b[33m',
      blue: '\x1b[34m',
      magenta: '\x1b[35m',
      green: '\x1b[32m',
      red: '\x1b[31m',
      reset: '\x1b[0m'
    };

    return `${colors[color] || ''}${text}${colors.reset}`;
  }

  /**
   * Display statistics
   */
  displayStatistics(stats) {
    console.log(`
╔════════════════════════════════════════════════════════════════╗
║                      GAME STATISTICS                           ║
╚════════════════════════════════════════════════════════════════╝

  Total Commands:     ${stats.totalCommands}
  Success Rate:       ${stats.successRate}
  Moves Made:         ${stats.movesCount}
  Rooms Visited:      ${stats.roomsVisited}
  Play Style:         ${stats.playerStyle}
  Difficulty:         ${stats.currentDifficulty}

════════════════════════════════════════════════════════════════
`);
  }

  /**
   * Display victory message
   */
  displayVictory() {
    console.log(`
╔════════════════════════════════════════════════════════════════╗
║                                                                ║
║                    🎉 CONGRATULATIONS! 🎉                      ║
║                                                                ║
║              You have completed your quest!                    ║
║                                                                ║
║         The Crystal of Eternity is now yours!                  ║
║                                                                ║
╚════════════════════════════════════════════════════════════════╝
`);
  }

  /**
   * Display game over message
   */
  displayGameOver() {
    console.log(`
╔════════════════════════════════════════════════════════════════╗
║                                                                ║
║                       GAME OVER                                ║
║                                                                ║
║              Thanks for playing!                               ║
║                                                                ║
╚════════════════════════════════════════════════════════════════╝
`);
  }

  /**
   * Prompt for input
   */
  prompt() {
    if (this.rl) {
      this.rl.prompt();
    }
  }

  /**
   * Close interface
   */
  close() {
    if (this.rl) {
      this.rl.close();
    }
  }
}
