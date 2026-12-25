/**
 * CommandParser - Converts natural language input into structured game commands
 * Handles synonyms, fuzzy matching, and context-aware parsing
 */

export class CommandParser {
  constructor() {
    // Command vocabulary with synonyms
    this.verbs = {
      movement: {
        keywords: ['go', 'move', 'walk', 'run', 'travel', 'head', 'proceed'],
        action: 'MOVE'
      },
      examine: {
        keywords: ['look', 'examine', 'inspect', 'check', 'view', 'read', 'search'],
        action: 'EXAMINE'
      },
      take: {
        keywords: ['take', 'get', 'grab', 'pick', 'acquire', 'collect'],
        action: 'TAKE'
      },
      drop: {
        keywords: ['drop', 'leave', 'discard', 'put'],
        action: 'DROP'
      },
      use: {
        keywords: ['use', 'activate', 'apply', 'employ', 'utilize'],
        action: 'USE'
      },
      talk: {
        keywords: ['talk', 'speak', 'chat', 'ask', 'tell', 'say'],
        action: 'TALK'
      },
      inventory: {
        keywords: ['inventory', 'inv', 'i', 'items', 'carrying'],
        action: 'INVENTORY'
      },
      help: {
        keywords: ['help', 'h', '?', 'commands'],
        action: 'HELP'
      },
      quit: {
        keywords: ['quit', 'exit', 'q', 'bye'],
        action: 'QUIT'
      }
    };

    // Direction mappings
    this.directions = {
      north: ['north', 'n'],
      south: ['south', 's'],
      east: ['east', 'e'],
      west: ['west', 'w'],
      up: ['up', 'u', 'climb'],
      down: ['down', 'd', 'descend']
    };

    // Common filler words to ignore
    this.fillerWords = new Set([
      'the', 'a', 'an', 'at', 'to', 'in', 'on', 'with', 'into', 'onto'
    ]);
  }

  /**
   * Parse natural language input into structured command
   * @param {string} input - Raw player input
   * @param {Object} context - Current game context (room, inventory, etc.)
   * @returns {Object} Parsed command object
   */
  parse(input, context = {}) {
    if (!input || typeof input !== 'string') {
      return this.createError('Invalid input');
    }

    const normalized = input.toLowerCase().trim();
    
    if (!normalized) {
      return this.createError('Empty command');
    }

    // Tokenize and filter
    const tokens = this.tokenize(normalized);
    
    if (tokens.length === 0) {
      return this.createError('No valid words found');
    }

    // Identify verb (action)
    const verbResult = this.identifyVerb(tokens);
    
    if (!verbResult) {
      return this.createError(`Unknown command: "${tokens[0]}". Type HELP for commands.`);
    }

    // Extract target/object
    const remainingTokens = tokens.slice(verbResult.consumed);
    const target = this.extractTarget(remainingTokens, verbResult.action, context);

    return {
      success: true,
      action: verbResult.action,
      target: target,
      raw: input,
      tokens: tokens
    };
  }

  /**
   * Tokenize input and remove filler words
   */
  tokenize(input) {
    return input
      .split(/\s+/)
      .filter(word => word.length > 0 && !this.fillerWords.has(word));
  }

  /**
   * Identify the verb/action from tokens
   */
  identifyVerb(tokens) {
    const firstToken = tokens[0];

    // Check each verb category
    for (const [category, config] of Object.entries(this.verbs)) {
      if (config.keywords.includes(firstToken)) {
        return {
          action: config.action,
          category: category,
          consumed: 1
        };
      }
    }

    // Check for direction-only commands (implicit "go")
    for (const [direction, aliases] of Object.entries(this.directions)) {
      if (aliases.includes(firstToken)) {
        return {
          action: 'MOVE',
          category: 'movement',
          consumed: 0 // Direction is the target, not consumed as verb
        };
      }
    }

    return null;
  }

  /**
   * Extract target/object from remaining tokens
   */
  extractTarget(tokens, action, context) {
    if (tokens.length === 0) {
      return null;
    }

    // For movement, check if it's a direction
    if (action === 'MOVE') {
      const direction = this.parseDirection(tokens);
      return direction ? { type: 'direction', value: direction } : null;
    }

    // For other actions, join remaining tokens as object name
    const objectName = tokens.join(' ');
    
    return {
      type: 'object',
      value: objectName,
      tokens: tokens
    };
  }

  /**
   * Parse direction from tokens
   */
  parseDirection(tokens) {
    const firstToken = tokens[0];
    
    for (const [direction, aliases] of Object.entries(this.directions)) {
      if (aliases.includes(firstToken)) {
        return direction;
      }
    }
    
    return null;
  }

  /**
   * Create error response
   */
  createError(message) {
    return {
      success: false,
      error: message
    };
  }

  /**
   * Get help text for available commands
   */
  getHelpText() {
    return `
╔════════════════════════════════════════════════════════╗
║              AVAILABLE COMMANDS                        ║
╚════════════════════════════════════════════════════════╝

MOVEMENT:
  GO [direction]     - Move in a direction
  NORTH, SOUTH, EAST, WEST, UP, DOWN (or N, S, E, W, U, D)

INTERACTION:
  LOOK [object]      - Examine something
  TAKE [item]        - Pick up an item
  DROP [item]        - Drop an item
  USE [item]         - Use an item
  TALK [character]   - Speak with someone

INFORMATION:
  INVENTORY (or I)   - Check your items
  HELP (or ?)        - Show this help

SYSTEM:
  QUIT (or Q)        - Exit game

Examples:
  > go north
  > examine door
  > take key
  > use key door
  > talk wizard
    `.trim();
  }
}
