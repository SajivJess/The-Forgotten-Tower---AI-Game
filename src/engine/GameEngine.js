/**
 * GameEngine - Core rule-based engine that processes commands and manages game logic
 * Validates actions, enforces rules, and coordinates state changes
 */

import { GameState } from './GameState.js';

export class GameEngine {
  constructor(worldData) {
    this.state = new GameState(worldData);
    this.actionHandlers = this.initializeActionHandlers();
  }

  /**
   * Initialize action handler mappings
   */
  initializeActionHandlers() {
    return {
      'MOVE': this.handleMove.bind(this),
      'EXAMINE': this.handleExamine.bind(this),
      'TAKE': this.handleTake.bind(this),
      'DROP': this.handleDrop.bind(this),
      'USE': this.handleUse.bind(this),
      'TALK': this.handleTalk.bind(this),
      'INVENTORY': this.handleInventory.bind(this),
      'HELP': this.handleHelp.bind(this),
      'QUIT': this.handleQuit.bind(this)
    };
  }

  /**
   * Execute a parsed command
   * @param {Object} command - Parsed command from CommandParser
   * @returns {Object} Execution result
   */
  executeCommand(command) {
    if (!command.success) {
      return {
        success: false,
        message: command.error,
        state: 'error'
      };
    }

    const handler = this.actionHandlers[command.action];
    
    if (!handler) {
      return {
        success: false,
        message: `Unknown action: ${command.action}`,
        state: 'error'
      };
    }

    // Execute action handler
    const result = handler(command);
    
    // Update metadata
    this.state.metadata.lastAction = {
      command: command,
      result: result,
      timestamp: Date.now()
    };

    return result;
  }

  /**
   * Handle MOVE action
   */
  handleMove(command) {
    if (!command.target || command.target.type !== 'direction') {
      return {
        success: false,
        message: 'Which direction do you want to go?',
        state: 'invalid'
      };
    }

    const result = this.state.movePlayer(command.target.value);
    
    return {
      ...result,
      state: result.success ? 'moved' : 'blocked',
      action: 'move',
      direction: command.target.value
    };
  }

  /**
   * Handle EXAMINE action
   */
  handleExamine(command) {
    const currentRoom = this.state.getCurrentRoom();

    // If no target, describe current room
    if (!command.target) {
      return {
        success: true,
        message: this.state.getRoomDescription(currentRoom),
        state: 'examined',
        target: 'room'
      };
    }

    const targetName = command.target.value;

    // Check for item in room
    const roomItemId = this.state.findItemInRoom(targetName, currentRoom);
    if (roomItemId) {
      const item = this.state.world.items.get(roomItemId);
      return {
        success: true,
        message: item.description || `It's a ${item.name}.`,
        state: 'examined',
        target: 'item',
        itemId: roomItemId
      };
    }

    // Check for item in inventory
    const invItemId = this.state.findItemInInventory(targetName);
    if (invItemId) {
      const item = this.state.world.items.get(invItemId);
      return {
        success: true,
        message: item.description || `It's a ${item.name}.`,
        state: 'examined',
        target: 'item',
        itemId: invItemId
      };
    }

    // Check for NPC
    const npc = this.findNPCInRoom(targetName, currentRoom);
    if (npc) {
      return {
        success: true,
        message: npc.description || `You see ${npc.name}.`,
        state: 'examined',
        target: 'npc',
        npcId: npc.id
      };
    }

    return {
      success: false,
      message: `You don't see "${targetName}" here.`,
      state: 'not_found'
    };
  }

  /**
   * Handle TAKE action
   */
  handleTake(command) {
    if (!command.target) {
      return {
        success: false,
        message: 'What do you want to take?',
        state: 'invalid'
      };
    }

    const result = this.state.takeItem(command.target.value);
    
    return {
      ...result,
      state: result.success ? 'taken' : 'failed',
      action: 'take'
    };
  }

  /**
   * Handle DROP action
   */
  handleDrop(command) {
    if (!command.target) {
      return {
        success: false,
        message: 'What do you want to drop?',
        state: 'invalid'
      };
    }

    const result = this.state.dropItem(command.target.value);
    
    return {
      ...result,
      state: result.success ? 'dropped' : 'failed',
      action: 'drop'
    };
  }

  /**
   * Handle USE action
   */
  handleUse(command) {
    if (!command.target) {
      return {
        success: false,
        message: 'What do you want to use?',
        state: 'invalid'
      };
    }

    const itemId = this.state.findItemInInventory(command.target.value);
    
    if (!itemId) {
      return {
        success: false,
        message: `You don't have "${command.target.value}".`,
        state: 'not_found'
      };
    }

    const item = this.state.world.items.get(itemId);
    const currentRoom = this.state.getCurrentRoom();

    // Check for item-specific use logic
    if (item.useLogic) {
      return this.executeItemLogic(item, currentRoom);
    }

    // Generic use
    if (item.usable) {
      item.used = true;
      return {
        success: true,
        message: item.useMessage || `You use the ${item.name}.`,
        state: 'used',
        itemId: itemId
      };
    }

    return {
      success: false,
      message: `You can't use the ${item.name} here.`,
      state: 'invalid'
    };
  }

  /**
   * Execute item-specific logic
   */
  executeItemLogic(item, currentRoom) {
    const logic = item.useLogic;

    // Check conditions
    if (logic.requiresRoom && currentRoom.id !== logic.requiresRoom) {
      return {
        success: false,
        message: logic.wrongRoomMessage || `You can't use that here.`,
        state: 'invalid'
      };
    }

    if (logic.requiresFlag && !this.state.hasFlag(logic.requiresFlag)) {
      return {
        success: false,
        message: logic.missingFlagMessage || `Nothing happens.`,
        state: 'invalid'
      };
    }

    // Execute effects
    if (logic.unlockRoom) {
      const targetRoom = this.state.world.rooms.get(logic.unlockRoom);
      if (targetRoom) {
        targetRoom.locked = false;
      }
    }

    if (logic.setFlag) {
      this.state.setFlag(logic.setFlag);
    }

    if (logic.revealItem) {
      const revealedItem = this.state.world.items.get(logic.revealItem);
      if (revealedItem) {
        revealedItem.discovered = true;
        currentRoom.items.add(logic.revealItem);
      }
    }

    item.used = true;

    return {
      success: true,
      message: logic.successMessage || `You use the ${item.name}.`,
      state: 'used',
      itemId: item.id,
      effects: logic
    };
  }

  /**
   * Handle TALK action
   */
  handleTalk(command) {
    if (!command.target) {
      return {
        success: false,
        message: 'Who do you want to talk to?',
        state: 'invalid'
      };
    }

    const currentRoom = this.state.getCurrentRoom();
    const npc = this.findNPCInRoom(command.target.value, currentRoom);

    if (!npc) {
      return {
        success: false,
        message: `There's no one named "${command.target.value}" here.`,
        state: 'not_found'
      };
    }

    // Get dialogue based on state
    const dialogue = this.getNPCDialogue(npc);

    return {
      success: true,
      message: `${npc.name}: "${dialogue}"`,
      state: 'talked',
      npcId: npc.id
    };
  }

  /**
   * Get NPC dialogue based on current state
   */
  getNPCDialogue(npc) {
    const dialogues = npc.dialogues || [];
    
    if (dialogues.length === 0) {
      return "I have nothing to say.";
    }

    // Check for conditional dialogues
    for (const dialogue of dialogues) {
      if (dialogue.condition) {
        const conditionMet = this.checkCondition(dialogue.condition);
        if (conditionMet) {
          return dialogue.text;
        }
      }
    }

    // Return default or state-based dialogue
    const stateIndex = Math.min(npc.dialogueState, dialogues.length - 1);
    const dialogue = dialogues[stateIndex];
    
    // Advance dialogue state if not repeating
    if (!dialogue.repeat) {
      npc.dialogueState = Math.min(npc.dialogueState + 1, dialogues.length - 1);
    }

    return dialogue.text || dialogue;
  }

  /**
   * Check condition for dialogue/events
   */
  checkCondition(condition) {
    if (condition.hasFlag) {
      return this.state.hasFlag(condition.hasFlag);
    }
    
    if (condition.hasItem) {
      return this.state.player.inventory.includes(condition.hasItem);
    }

    if (condition.inRoom) {
      return this.state.player.currentRoom === condition.inRoom;
    }

    return true;
  }

  /**
   * Handle INVENTORY action
   */
  handleInventory(command) {
    return {
      success: true,
      message: this.state.getInventory(),
      state: 'inventory'
    };
  }

  /**
   * Handle HELP action
   */
  handleHelp(command) {
    return {
      success: true,
      message: 'Help text will be provided by the parser.',
      state: 'help'
    };
  }

  /**
   * Handle QUIT action
   */
  handleQuit(command) {
    this.state.metadata.gameOver = true;
    
    return {
      success: true,
      message: 'Thanks for playing!',
      state: 'quit'
    };
  }

  /**
   * Find NPC in current room
   */
  findNPCInRoom(npcName, room) {
    const normalized = npcName.toLowerCase();
    
    for (const npcId of room.npcs) {
      const npc = this.state.world.npcs.get(npcId);
      if (npc && (npc.name.toLowerCase().includes(normalized) || 
                  normalized.includes(npc.name.toLowerCase()))) {
        return { ...npc, id: npcId };
      }
    }
    
    return null;
  }

  /**
   * Get current game state
   */
  getState() {
    return this.state;
  }

  /**
   * Check if game is over
   */
  isGameOver() {
    return this.state.metadata.gameOver;
  }
}
