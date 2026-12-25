/**
 * GameState - Manages the complete game state including player, world, and progression
 * Implements state validation and persistence
 */

export class GameState {
  constructor(worldData) {
    this.worldData = worldData;
    
    // Player state
    this.player = {
      currentRoom: worldData.startRoom || 'entrance',
      inventory: [],
      maxInventorySize: 10,
      health: 100,
      score: 0,
      moves: 0,
      flags: new Set() // Game progression flags
    };

    // World state (mutable room/item states)
    this.world = {
      rooms: this.initializeRooms(worldData.rooms),
      items: this.initializeItems(worldData.items),
      npcs: this.initializeNPCs(worldData.npcs)
    };

    // Game metadata
    this.metadata = {
      startTime: Date.now(),
      lastAction: null,
      gameOver: false,
      victory: false
    };
  }

  /**
   * Initialize room states from world data
   */
  initializeRooms(roomsData) {
    const rooms = new Map();
    
    for (const [id, data] of Object.entries(roomsData)) {
      rooms.set(id, {
        id,
        ...data,
        visited: false,
        items: new Set(data.items || []),
        npcs: new Set(data.npcs || []),
        locked: data.locked || false,
        hidden: data.hidden || false
      });
    }
    
    return rooms;
  }

  /**
   * Initialize item states
   */
  initializeItems(itemsData) {
    const items = new Map();
    
    for (const [id, data] of Object.entries(itemsData)) {
      items.set(id, {
        id,
        ...data,
        location: data.location || null, // room id or 'player'
        used: false,
        discovered: !data.hidden
      });
    }
    
    return items;
  }

  /**
   * Initialize NPC states
   */
  initializeNPCs(npcsData) {
    const npcs = new Map();
    
    for (const [id, data] of Object.entries(npcsData)) {
      npcs.set(id, {
        id,
        ...data,
        location: data.location,
        dialogueState: 0,
        questGiven: false,
        questComplete: false
      });
    }
    
    return npcs;
  }

  /**
   * Get current room data
   */
  getCurrentRoom() {
    return this.world.rooms.get(this.player.currentRoom);
  }

  /**
   * Move player to new room
   * @returns {Object} Result with success status and message
   */
  movePlayer(direction) {
    const currentRoom = this.getCurrentRoom();
    
    if (!currentRoom) {
      return { success: false, message: 'Error: Invalid room state' };
    }

    // Check if exit exists
    const exits = currentRoom.exits || {};
    const targetRoomId = exits[direction];

    if (!targetRoomId) {
      return { 
        success: false, 
        message: `You can't go ${direction} from here.` 
      };
    }

    const targetRoom = this.world.rooms.get(targetRoomId);

    if (!targetRoom) {
      return { success: false, message: 'Error: Target room not found' };
    }

    // Check if exit is locked
    if (targetRoom.locked) {
      const unlockItem = targetRoom.unlockItem;
      if (!this.player.inventory.includes(unlockItem)) {
        return { 
          success: false, 
          message: targetRoom.lockedMessage || 'This way is locked.' 
        };
      }
    }

    // Move player
    this.player.currentRoom = targetRoomId;
    this.player.moves++;
    targetRoom.visited = true;

    return {
      success: true,
      message: this.getRoomDescription(targetRoom),
      room: targetRoomId
    };
  }

  /**
   * Get formatted room description
   */
  getRoomDescription(room) {
    let desc = `\n${room.name}\n${'='.repeat(room.name.length)}\n\n`;
    
    // Full description on first visit, brief on subsequent
    desc += room.visited ? (room.briefDesc || room.description) : room.description;
    desc += '\n';

    // List visible items
    const visibleItems = Array.from(room.items)
      .filter(itemId => {
        const item = this.world.items.get(itemId);
        return item && item.discovered;
      });

    if (visibleItems.length > 0) {
      desc += '\nYou see: ';
      desc += visibleItems.map(id => this.world.items.get(id).name).join(', ');
      desc += '\n';
    }

    // List NPCs
    if (room.npcs && room.npcs.size > 0) {
      desc += '\nPresent: ';
      desc += Array.from(room.npcs)
        .map(id => this.world.npcs.get(id)?.name)
        .filter(Boolean)
        .join(', ');
      desc += '\n';
    }

    // List exits
    const exits = Object.keys(room.exits || {});
    if (exits.length > 0) {
      desc += `\nExits: ${exits.join(', ')}`;
    }

    return desc;
  }

  /**
   * Add item to player inventory
   */
  takeItem(itemName) {
    const currentRoom = this.getCurrentRoom();
    
    // Find item in room
    const itemId = this.findItemInRoom(itemName, currentRoom);
    
    if (!itemId) {
      return { 
        success: false, 
        message: `You don't see "${itemName}" here.` 
      };
    }

    const item = this.world.items.get(itemId);

    // Check if item can be taken
    if (item.fixed) {
      return { 
        success: false, 
        message: item.fixedMessage || `You can't take the ${item.name}.` 
      };
    }

    // Check inventory space
    if (this.player.inventory.length >= this.player.maxInventorySize) {
      return { 
        success: false, 
        message: 'Your inventory is full.' 
      };
    }

    // Take item
    currentRoom.items.delete(itemId);
    this.player.inventory.push(itemId);
    item.location = 'player';

    return {
      success: true,
      message: `Taken: ${item.name}`,
      item: itemId
    };
  }

  /**
   * Drop item from inventory
   */
  dropItem(itemName) {
    const itemId = this.findItemInInventory(itemName);
    
    if (!itemId) {
      return { 
        success: false, 
        message: `You don't have "${itemName}".` 
      };
    }

    const item = this.world.items.get(itemId);
    const currentRoom = this.getCurrentRoom();

    // Drop item
    this.player.inventory = this.player.inventory.filter(id => id !== itemId);
    currentRoom.items.add(itemId);
    item.location = this.player.currentRoom;

    return {
      success: true,
      message: `Dropped: ${item.name}`,
      item: itemId
    };
  }

  /**
   * Find item in current room by name (fuzzy match)
   */
  findItemInRoom(itemName, room) {
    const normalized = itemName.toLowerCase();
    
    for (const itemId of room.items) {
      const item = this.world.items.get(itemId);
      if (item && item.discovered) {
        if (item.name.toLowerCase().includes(normalized) || 
            normalized.includes(item.name.toLowerCase())) {
          return itemId;
        }
      }
    }
    
    return null;
  }

  /**
   * Find item in player inventory
   */
  findItemInInventory(itemName) {
    const normalized = itemName.toLowerCase();
    
    for (const itemId of this.player.inventory) {
      const item = this.world.items.get(itemId);
      if (item.name.toLowerCase().includes(normalized) || 
          normalized.includes(item.name.toLowerCase())) {
        return itemId;
      }
    }
    
    return null;
  }

  /**
   * Get inventory list
   */
  getInventory() {
    if (this.player.inventory.length === 0) {
      return 'You are carrying nothing.';
    }

    let inv = 'You are carrying:\n';
    this.player.inventory.forEach(itemId => {
      const item = this.world.items.get(itemId);
      inv += `  - ${item.name}\n`;
    });
    
    return inv.trim();
  }

  /**
   * Set game flag for progression tracking
   */
  setFlag(flag) {
    this.player.flags.add(flag);
  }

  /**
   * Check if flag is set
   */
  hasFlag(flag) {
    return this.player.flags.has(flag);
  }

  /**
   * Export state for saving
   */
  export() {
    return {
      player: {
        ...this.player,
        flags: Array.from(this.player.flags)
      },
      world: {
        rooms: Array.from(this.world.rooms.entries()),
        items: Array.from(this.world.items.entries()),
        npcs: Array.from(this.world.npcs.entries())
      },
      metadata: this.metadata
    };
  }
}
