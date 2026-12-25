/**
 * GameMaster - AI-driven adaptive layer that observes player behavior
 * and dynamically adjusts hints, difficulty, and narrative responses
 */

export class GameMaster {
  constructor(gameEngine) {
    this.engine = gameEngine;
    
    // Player behavior tracking
    this.analytics = {
      commandHistory: [],
      failedAttempts: new Map(), // location/action -> count
      timeInRoom: new Map(), // roomId -> seconds
      explorationPattern: [],
      lastRoomChange: Date.now(),
      puzzleAttempts: new Map()
    };

    // Adaptive parameters
    this.difficulty = {
      level: 'normal', // easy, normal, hard
      hintThreshold: 3, // Failed attempts before hint
      hintCooldown: 60000, // 1 minute between hints
      lastHintTime: 0
    };

    // Hint system
    this.hints = {
      contextual: new Map(), // roomId -> hints array
      progressive: true // Hints get more specific
    };

    // Narrative adaptation
    this.narrative = {
      playerStyle: 'explorer', // explorer, rusher, methodical
      encouragementLevel: 0,
      frustrationDetected: false
    };
  }

  /**
   * Process command and result, update analytics
   * @param {Object} command - Parsed command
   * @param {Object} result - Execution result
   * @returns {Object} Enhanced result with AI additions
   */
  processAction(command, result) {
    // Track command
    this.trackCommand(command, result);

    // Analyze player behavior
    this.analyzePlayerBehavior();

    // Generate adaptive response
    const enhancement = this.generateEnhancement(command, result);

    // Combine original result with AI enhancements
    return {
      ...result,
      ai: enhancement
    };
  }

  /**
   * Track command in analytics
   */
  trackCommand(command, result) {
    const entry = {
      command: command,
      result: result,
      timestamp: Date.now(),
      room: this.engine.state.player.currentRoom
    };

    this.analytics.commandHistory.push(entry);

    // Keep only last 50 commands
    if (this.analytics.commandHistory.length > 50) {
      this.analytics.commandHistory.shift();
    }

    // Track failures
    if (!result.success) {
      const key = `${entry.room}:${command.action}`;
      const count = this.analytics.failedAttempts.get(key) || 0;
      this.analytics.failedAttempts.set(key, count + 1);
    }

    // Track room time
    if (result.state === 'moved') {
      const currentRoom = this.analytics.commandHistory[this.analytics.commandHistory.length - 2]?.room;
      if (currentRoom) {
        const timeSpent = Date.now() - this.analytics.lastRoomChange;
        const totalTime = this.analytics.timeInRoom.get(currentRoom) || 0;
        this.analytics.timeInRoom.set(currentRoom, totalTime + timeSpent);
      }
      this.analytics.lastRoomChange = Date.now();
      this.analytics.explorationPattern.push(result.room);
    }
  }

  /**
   * Analyze player behavior patterns
   */
  analyzePlayerBehavior() {
    const recentCommands = this.analytics.commandHistory.slice(-10);
    
    if (recentCommands.length < 5) return;

    // Detect player style
    const moveCount = recentCommands.filter(c => c.command.action === 'MOVE').length;
    const examineCount = recentCommands.filter(c => c.command.action === 'EXAMINE').length;
    
    if (examineCount > moveCount * 2) {
      this.narrative.playerStyle = 'methodical';
    } else if (moveCount > examineCount * 2) {
      this.narrative.playerStyle = 'rusher';
    } else {
      this.narrative.playerStyle = 'explorer';
    }

    // Detect frustration (multiple failures in same location)
    const currentRoom = this.engine.state.player.currentRoom;
    let recentFailures = 0;
    
    for (let i = recentCommands.length - 1; i >= 0; i--) {
      const cmd = recentCommands[i];
      if (cmd.room === currentRoom && !cmd.result.success) {
        recentFailures++;
      }
    }

    this.narrative.frustrationDetected = recentFailures >= 3;
  }

  /**
   * Generate AI enhancement for result
   */
  generateEnhancement(command, result) {
    const enhancement = {
      hint: null,
      encouragement: null,
      observation: null,
      difficultyAdjustment: null
    };

    // Check if hint should be provided
    if (this.shouldProvideHint(command, result)) {
      enhancement.hint = this.generateHint(command, result);
    }

    // Add encouragement if player is struggling
    if (this.narrative.frustrationDetected) {
      enhancement.encouragement = this.generateEncouragement();
    }

    // Add observations for methodical players
    if (this.narrative.playerStyle === 'methodical' && Math.random() > 0.7) {
      enhancement.observation = this.generateObservation();
    }

    // Suggest difficulty adjustment if needed
    if (this.shouldAdjustDifficulty()) {
      enhancement.difficultyAdjustment = this.suggestDifficultyChange();
    }

    return enhancement;
  }

  /**
   * Determine if hint should be provided
   */
  shouldProvideHint(command, result) {
    if (result.success) return false;

    const currentRoom = this.engine.state.player.currentRoom;
    const key = `${currentRoom}:${command.action}`;
    const failures = this.analytics.failedAttempts.get(key) || 0;

    // Check threshold and cooldown
    const timeSinceLastHint = Date.now() - this.difficulty.lastHintTime;
    
    return failures >= this.difficulty.hintThreshold && 
           timeSinceLastHint > this.difficulty.hintCooldown;
  }

  /**
   * Generate contextual hint
   */
  generateHint(command, result) {
    const currentRoom = this.engine.state.player.currentRoom;
    const roomData = this.engine.state.getCurrentRoom();
    
    // Get progressive hints for this room
    const roomHints = this.getProgressiveHints(currentRoom, roomData);
    
    if (roomHints.length > 0) {
      this.difficulty.lastHintTime = Date.now();
      return roomHints[0];
    }

    // Generic hints based on action
    const genericHints = {
      'MOVE': 'Try examining your surroundings for clues about where to go.',
      'USE': 'Make sure you\'re in the right location to use that item.',
      'TAKE': 'Not everything can be taken. Try examining it first.',
      'EXAMINE': 'Look around carefully. Sometimes details matter.'
    };

    return genericHints[command.action] || 'Try a different approach.';
  }

  /**
   * Get progressive hints for a room
   */
  getProgressiveHints(roomId, roomData) {
    const hints = [];
    const key = `${roomId}:${this.engine.state.player.currentRoom}`;
    const attempts = this.analytics.failedAttempts.get(key) || 0;

    // Generate hints based on room state
    const currentRoom = this.engine.state.getCurrentRoom();
    
    // Hint about locked exits
    if (currentRoom.exits) {
      for (const [direction, targetId] of Object.entries(currentRoom.exits)) {
        const targetRoom = this.engine.state.world.rooms.get(targetId);
        if (targetRoom && targetRoom.locked) {
          if (attempts >= 3) {
            hints.push(`The way ${direction} seems to be locked. Perhaps you need a key?`);
          }
          if (attempts >= 5 && targetRoom.unlockItem) {
            const item = this.engine.state.world.items.get(targetRoom.unlockItem);
            hints.push(`You might need to find a ${item?.name || 'key'} to go ${direction}.`);
          }
        }
      }
    }

    // Hint about items
    if (currentRoom.items.size > 0 && attempts >= 4) {
      hints.push('Have you examined everything in this room carefully?');
    }

    // Hint about NPCs
    if (currentRoom.npcs.size > 0 && attempts >= 3) {
      hints.push('Maybe someone here can help you.');
    }

    return hints;
  }

  /**
   * Generate encouragement message
   */
  generateEncouragement() {
    const messages = [
      'Keep trying! Adventure games require patience.',
      'You\'re on the right track. Think it through.',
      'Don\'t give up! The solution is within reach.',
      'Take a moment to review what you know.',
      'Sometimes stepping back helps you see the solution.'
    ];

    this.narrative.encouragementLevel++;
    return messages[Math.min(this.narrative.encouragementLevel - 1, messages.length - 1)];
  }

  /**
   * Generate observation for methodical players
   */
  generateObservation() {
    const observations = [
      'Your thorough approach is commendable.',
      'You notice details others might miss.',
      'Your careful examination reveals subtle clues.',
      'Patience often reveals hidden secrets.'
    ];

    return observations[Math.floor(Math.random() * observations.length)];
  }

  /**
   * Check if difficulty should be adjusted
   */
  shouldAdjustDifficulty() {
    const totalCommands = this.analytics.commandHistory.length;
    
    if (totalCommands < 20) return false;

    const recentCommands = this.analytics.commandHistory.slice(-20);
    const successRate = recentCommands.filter(c => c.result.success).length / 20;

    // Suggest easier if success rate < 40%
    if (successRate < 0.4 && this.difficulty.level !== 'easy') {
      return true;
    }

    // Suggest harder if success rate > 90%
    if (successRate > 0.9 && this.difficulty.level !== 'hard') {
      return true;
    }

    return false;
  }

  /**
   * Suggest difficulty change
   */
  suggestDifficultyChange() {
    const recentCommands = this.analytics.commandHistory.slice(-20);
    const successRate = recentCommands.filter(c => c.result.success).length / 20;

    if (successRate < 0.4) {
      return {
        suggestion: 'easier',
        message: 'Would you like more frequent hints? (Difficulty can be adjusted)'
      };
    } else {
      return {
        suggestion: 'harder',
        message: 'You\'re doing great! Want a bigger challenge? (Difficulty can be adjusted)'
      };
    }
  }

  /**
   * Adjust difficulty level
   */
  setDifficulty(level) {
    const levels = {
      easy: { hintThreshold: 2, hintCooldown: 30000 },
      normal: { hintThreshold: 3, hintCooldown: 60000 },
      hard: { hintThreshold: 5, hintCooldown: 120000 }
    };

    if (levels[level]) {
      this.difficulty.level = level;
      this.difficulty.hintThreshold = levels[level].hintThreshold;
      this.difficulty.hintCooldown = levels[level].hintCooldown;
    }
  }

  /**
   * Get player statistics
   */
  getStatistics() {
    const totalCommands = this.analytics.commandHistory.length;
    const successfulCommands = this.analytics.commandHistory.filter(c => c.result.success).length;
    const successRate = totalCommands > 0 ? (successfulCommands / totalCommands * 100).toFixed(1) : 0;

    return {
      totalCommands,
      successRate: `${successRate}%`,
      playerStyle: this.narrative.playerStyle,
      roomsVisited: new Set(this.analytics.explorationPattern).size,
      currentDifficulty: this.difficulty.level,
      movesCount: this.engine.state.player.moves
    };
  }

  /**
   * Format AI enhancement for display
   */
  formatEnhancement(enhancement) {
    const parts = [];

    if (enhancement.hint) {
      parts.push(`\n💡 Hint: ${enhancement.hint}`);
    }

    if (enhancement.encouragement) {
      parts.push(`\n✨ ${enhancement.encouragement}`);
    }

    if (enhancement.observation) {
      parts.push(`\n👁️  ${enhancement.observation}`);
    }

    return parts.join('');
  }
}
