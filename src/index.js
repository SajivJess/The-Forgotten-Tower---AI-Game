/**
 * Main entry point for the Retro Text Adventure Game
 * Coordinates all components: Parser, Engine, AI Game Master, and Interface
 */

import { readFileSync } from 'fs';
import { CommandParser } from './parser/CommandParser.js';
import { GameEngine } from './engine/GameEngine.js';
import { GameMaster } from './ai/GameMaster.js';
import { GameInterface } from './interface/GameInterface.js';

class Game {
  constructor() {
    // Load world data
    this.worldData = this.loadWorldData();
    
    // Initialize components
    this.parser = new CommandParser();
    this.engine = new GameEngine(this.worldData);
    this.gameMaster = new GameMaster(this.engine);
    this.interface = new GameInterface();
    
    // Game state
    this.running = false;
  }

  /**
   * Load world data from JSON file
   */
  loadWorldData() {
    try {
      const worldUrl = new URL('../data/world.json', import.meta.url);
      const data = readFileSync(worldUrl, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      console.error('Error loading world data:', error.message);
      process.exit(1);
    }
  }

  /**
   * Start the game
   */
  start() {
    this.running = true;
    
    // Display welcome screen
    this.interface.displayWelcome(this.worldData);
    
    // Show initial room
    const initialRoom = this.engine.state.getCurrentRoom();
    console.log(this.engine.state.getRoomDescription(initialRoom));
    
    // Initialize readline interface
    const rl = this.interface.initialize();
    
    // Set up input handler
    rl.on('line', (input) => {
      this.processInput(input.trim());
      
      if (this.running) {
        this.interface.prompt();
      }
    });
    
    rl.on('close', () => {
      this.stop();
    });
    
    // Show first prompt
    this.interface.prompt();
  }

  /**
   * Process player input
   */
  processInput(input) {
    if (!input) {
      return;
    }

    // Special commands
    if (input.toLowerCase() === 'stats') {
      const stats = this.gameMaster.getStatistics();
      this.interface.displayStatistics(stats);
      return;
    }

    // Parse command
    const command = this.parser.parse(input, {
      room: this.engine.state.getCurrentRoom(),
      inventory: this.engine.state.player.inventory
    });

    // Handle help specially
    if (command.success && command.action === 'HELP') {
      console.log(this.parser.getHelpText());
      return;
    }

    // Execute command through engine
    const result = this.engine.executeCommand(command);
    
    // Process through AI Game Master
    const enhancedResult = this.gameMaster.processAction(command, result);
    
    // Display result
    this.interface.displayResult(result, enhancedResult.ai);
    
    // Check for game-ending conditions
    if (result.state === 'quit') {
      this.handleQuit();
      return;
    }

    // Check for victory condition
    if (this.checkVictoryCondition()) {
      this.handleVictory();
      return;
    }
  }

  /**
   * Check if player has won
   */
  checkVictoryCondition() {
    // Victory: player has the magic crystal
    return this.engine.state.player.inventory.includes('magic_crystal');
  }

  /**
   * Handle victory
   */
  handleVictory() {
    this.interface.displayVictory();
    
    const stats = this.gameMaster.getStatistics();
    this.interface.displayStatistics(stats);
    
    this.stop();
  }

  /**
   * Handle quit
   */
  handleQuit() {
    this.interface.displayGameOver();
    
    const stats = this.gameMaster.getStatistics();
    this.interface.displayStatistics(stats);
    
    this.stop();
  }

  /**
   * Stop the game
   */
  stop() {
    this.running = false;
    this.interface.close();
    process.exit(0);
  }
}

// Start the game
const game = new Game();
game.start();
