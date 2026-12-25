"""
Streamlit UI for Retro Text Adventure Game
Provides a web-based interface for the game engine
"""

import streamlit as st
import subprocess
import json
import os
import html
import tempfile
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
WORLD_PATH = BASE_DIR / "data" / "world.json"

# Page configuration
st.set_page_config(
    page_title="The Forgotten Tower",
    page_icon="🏰",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Custom CSS for retro terminal look
st.markdown("""
<style>
    .main {
        background-color: #0a0a0a;
    }
    .stTextInput > div > div > input {
        background-color: #1a1a1a;
        color: #00ff00;
        font-family: 'Courier New', monospace;
        border: 2px solid #00ff00;
    }
    .game-output {
        background-color: #000000;
        color: #00ff00;
        font-family: 'Courier New', monospace;
        padding: 20px;
        border: 2px solid #00ff00;
        border-radius: 5px;
        min-height: 400px;
        max-height: 600px;
        overflow-y: auto;
        white-space: pre-wrap;
        line-height: 1.6;
    }
    .stats-box {
        background-color: #1a1a1a;
        color: #00ff00;
        font-family: 'Courier New', monospace;
        padding: 15px;
        border: 2px solid #00ff00;
        border-radius: 5px;
        margin: 10px 0;
    }
    .title-box {
        background-color: #000000;
        color: #00ff00;
        font-family: 'Courier New', monospace;
        padding: 20px;
        border: 2px solid #00ff00;
        border-radius: 5px;
        text-align: center;
        margin-bottom: 20px;
    }
    .inventory-item {
        background-color: #1a1a1a;
        color: #ffff00;
        padding: 5px 10px;
        margin: 5px;
        border-radius: 3px;
        display: inline-block;
    }
</style>
""", unsafe_allow_html=True)

# Initialize session state
if 'game_state' not in st.session_state:
    st.session_state.game_state = {
        'history': [],
        'current_room': 'forest_entrance',
        'inventory': [],
        'flags': set(),
        'command_count': 0,
        'game_over': False,
        'victory': False
    }

if 'world_data' not in st.session_state:
    # Load world data
    try:
        with open(WORLD_PATH, 'r', encoding='utf-8') as f:
            st.session_state.world_data = json.load(f)
    except Exception as e:
        st.error(f"Error loading world data: {e}")
        st.session_state.world_data = None

def execute_node_command(command):
    """Execute a command through the Node.js game engine"""
    temp_path = None
    try:
        script = f"""
import {{ readFileSync }} from 'fs';
import {{ CommandParser }} from './src/parser/CommandParser.js';
import {{ GameEngine }} from './src/engine/GameEngine.js';

const worldData = JSON.parse(readFileSync('./data/world.json', 'utf8'));
const parser = new CommandParser();
const engine = new GameEngine(worldData);

// Restore game state
engine.state.player.currentRoom = {json.dumps(st.session_state.game_state['current_room'])};
engine.state.player.inventory = {json.dumps(st.session_state.game_state['inventory'])};

const command = parser.parse({json.dumps(command)}, {{
    room: engine.state.getCurrentRoom(),
    inventory: engine.state.player.inventory
}});

const result = engine.executeCommand(command);
console.log(JSON.stringify({{
    result: result,
    currentRoom: engine.state.player.currentRoom,
    inventory: engine.state.player.inventory
}}));
"""
        with tempfile.NamedTemporaryFile(
            mode='w', encoding='utf-8', suffix='.mjs', dir=str(BASE_DIR), delete=False
        ) as f:
            f.write(script)
            temp_path = f.name

        result = subprocess.run(
            ['node', temp_path],
            cwd=str(BASE_DIR),
            capture_output=True,
            text=True,
            timeout=5
        )

        if result.returncode == 0:
            return json.loads(result.stdout)
        return {'error': result.stderr}

    except Exception as e:
        return {'error': str(e)}
    finally:
        if temp_path and os.path.exists(temp_path):
            try:
                os.remove(temp_path)
            except OSError:
                pass

def format_room_description(room_id):
    """Format room description with items and exits"""
    if not st.session_state.world_data:
        return "Error: World data not loaded"
    
    room = st.session_state.world_data['rooms'].get(room_id)
    if not room:
        return "Unknown location"
    
    output = f"\n{'='*60}\n"
    output += f"{room['name']}\n"
    output += f"{'='*60}\n\n"
    output += f"{room['description']}\n\n"
    
    # Show items in room
    items_here = [item_id for item_id, item in st.session_state.world_data['items'].items() 
                  if item['location'] == room_id and item_id not in st.session_state.game_state['inventory']]
    
    if items_here:
        output += "You can see:\n"
        for item_id in items_here:
            item = st.session_state.world_data['items'][item_id]
            output += f"  • {item['name']}\n"
        output += "\n"
    
    # Show exits
    if room['exits']:
        output += "Exits: " + ", ".join(room['exits'].keys()).upper() + "\n"
    
    return output

def process_command(command):
    """Process a game command"""
    if not command.strip():
        return
    
    command = command.strip().lower()
    st.session_state.game_state['command_count'] += 1
    
    # Add command to history
    st.session_state.game_state['history'].append({
        'type': 'command',
        'text': f"> {command}"
    })
    
    # Handle special commands
    if command in ['quit', 'exit', 'q']:
        st.session_state.game_state['game_over'] = True
        st.session_state.game_state['history'].append({
            'type': 'system',
            'text': "Thanks for playing!"
        })
        return
    
    if command in ['help', 'h', '?']:
        help_text = """
Available Commands:
  MOVEMENT: go [direction], north/n, south/s, east/e, west/w, up/u, down/d
  ACTIONS: look [object], take [item], drop [item], use [item], talk [npc]
  INFO: inventory/i, help/?, stats
  SYSTEM: quit/q
"""
        st.session_state.game_state['history'].append({
            'type': 'help',
            'text': help_text
        })
        return
    
    if command in ['inventory', 'inv', 'i']:
        if st.session_state.game_state['inventory']:
            inv_text = "You are carrying:\n"
            for item_id in st.session_state.game_state['inventory']:
                item = st.session_state.world_data['items'][item_id]
                inv_text += f"  • {item['name']}\n"
        else:
            inv_text = "Your inventory is empty."
        
        st.session_state.game_state['history'].append({
            'type': 'info',
            'text': inv_text
        })
        return
    
    if command == 'look':
        room_desc = format_room_description(st.session_state.game_state['current_room'])
        st.session_state.game_state['history'].append({
            'type': 'description',
            'text': room_desc
        })
        return
    
    # Handle movement
    directions = ['north', 'n', 'south', 's', 'east', 'e', 'west', 'w', 'up', 'u', 'down', 'd']
    direction_map = {'n': 'north', 's': 'south', 'e': 'east', 'w': 'west', 'u': 'up', 'd': 'down'}
    
    words = command.split()
    if words[0] in directions or (words[0] == 'go' and len(words) > 1 and words[1] in directions):
        direction = words[1] if words[0] == 'go' else words[0]
        direction = direction_map.get(direction, direction)
        
        room = st.session_state.world_data['rooms'][st.session_state.game_state['current_room']]
        
        if direction in room['exits']:
            next_room_id = room['exits'][direction]
            next_room = st.session_state.world_data['rooms'][next_room_id]
            
            # Check if room is locked
            if next_room.get('locked', False):
                unlock_item = next_room.get('unlockItem')
                if unlock_item not in st.session_state.game_state['inventory']:
                    st.session_state.game_state['history'].append({
                        'type': 'error',
                        'text': next_room.get('lockedMessage', 'This way is locked.')
                    })
                    return
            
            st.session_state.game_state['current_room'] = next_room_id
            room_desc = format_room_description(next_room_id)
            st.session_state.game_state['history'].append({
                'type': 'description',
                'text': room_desc
            })
            
            # Check victory condition
            if 'magic_crystal' in st.session_state.game_state['inventory']:
                st.session_state.game_state['victory'] = True
                st.session_state.game_state['game_over'] = True
                st.session_state.game_state['history'].append({
                    'type': 'victory',
                    'text': "\n🎉 VICTORY! 🎉\n\nYou have claimed the Crystal of Eternity!\nThe tower's power is now yours!\n"
                })
        else:
            st.session_state.game_state['history'].append({
                'type': 'error',
                'text': f"You can't go {direction} from here."
            })
        return
    
    # Handle take
    if words[0] in ['take', 'get', 'grab', 'pick']:
        item_name = ' '.join(words[1:])
        room_id = st.session_state.game_state['current_room']
        
        # Find item
        for item_id, item in st.session_state.world_data['items'].items():
            if item['location'] == room_id and item_name in item['name']:
                if item.get('fixed', False):
                    st.session_state.game_state['history'].append({
                        'type': 'error',
                        'text': f"You can't take the {item['name']}."
                    })
                else:
                    st.session_state.game_state['inventory'].append(item_id)
                    st.session_state.game_state['history'].append({
                        'type': 'success',
                        'text': f"Taken: {item['name']}"
                    })
                return
        
        st.session_state.game_state['history'].append({
            'type': 'error',
            'text': f"You don't see any '{item_name}' here."
        })
        return
    
    # Handle use
    if words[0] == 'use':
        item_name = ' '.join(words[1:])
        
        for item_id in st.session_state.game_state['inventory']:
            item = st.session_state.world_data['items'][item_id]
            if item_name in item['name'] and item.get('usable', False):
                use_logic = item.get('useLogic', {})
                required_room = use_logic.get('requiresRoom')
                
                if required_room == st.session_state.game_state['current_room']:
                    unlock_room = use_logic.get('unlockRoom')
                    if unlock_room:
                        st.session_state.world_data['rooms'][unlock_room]['locked'] = False
                    
                    st.session_state.game_state['history'].append({
                        'type': 'success',
                        'text': use_logic.get('successMessage', f"You used the {item['name']}.")
                    })
                else:
                    st.session_state.game_state['history'].append({
                        'type': 'error',
                        'text': use_logic.get('wrongRoomMessage', "Nothing happens.")
                    })
                return
        
        st.session_state.game_state['history'].append({
            'type': 'error',
            'text': f"You don't have a '{item_name}' or can't use it."
        })
        return
    
    # Default response
    st.session_state.game_state['history'].append({
        'type': 'error',
        'text': f"I don't understand '{command}'. Type HELP for commands."
    })

# Main UI
st.markdown("""
<div class="title-box">
    <h1>🏰 THE FORGOTTEN TOWER 🏰</h1>
    <p>A Retro Text Adventure with AI Game Master</p>
</div>
""", unsafe_allow_html=True)

# Sidebar
with st.sidebar:
    st.markdown("### 📊 Game Stats")
    
    stats_html = f"""
    <div class="stats-box">
        <strong>Commands:</strong> {st.session_state.game_state['command_count']}<br>
        <strong>Location:</strong> {st.session_state.world_data['rooms'][st.session_state.game_state['current_room']]['name'] if st.session_state.world_data else 'Unknown'}<br>
        <strong>Items:</strong> {len(st.session_state.game_state['inventory'])}
    </div>
    """
    st.markdown(stats_html, unsafe_allow_html=True)
    
    st.markdown("### 🎒 Inventory")
    if st.session_state.game_state['inventory']:
        for item_id in st.session_state.game_state['inventory']:
            item = st.session_state.world_data['items'][item_id]
            st.markdown(f'<div class="inventory-item">• {item["name"]}</div>', unsafe_allow_html=True)
    else:
        st.info("Empty")
    
    st.markdown("---")
    st.markdown("### 💡 Quick Commands")
    st.markdown("""
    - `look` - Examine room
    - `inventory` or `i` - Check items
    - `help` - Show all commands
    - `north/south/east/west` - Move
    - `take [item]` - Pick up item
    - `use [item]` - Use item
    """)
    
    if st.button("🔄 New Game", use_container_width=True):
        st.session_state.game_state = {
            'history': [],
            'current_room': 'forest_entrance',
            'inventory': [],
            'flags': set(),
            'command_count': 0,
            'game_over': False,
            'victory': False
        }
        # Reload world data
        with open(WORLD_PATH, 'r', encoding='utf-8') as f:
            st.session_state.world_data = json.load(f)
        st.rerun()

# Main game area
col1, col2 = st.columns([3, 1])

with col1:
    # Game output
    if not st.session_state.game_state['history']:
        # Show initial room
        initial_desc = format_room_description(st.session_state.game_state['current_room'])
        st.session_state.game_state['history'].append({
            'type': 'description',
            'text': initial_desc
        })
    
    # Display history
    output_text = ""
    for entry in st.session_state.game_state['history']:
        output_text += entry['text'] + "\n\n"
    
    st.markdown(f'<div class="game-output">{html.escape(output_text)}</div>', unsafe_allow_html=True)
    
    # Command input
    if not st.session_state.game_state['game_over']:
        command = st.text_input(
            "Enter command:",
            key="command_input",
            placeholder="What do you want to do?",
            label_visibility="collapsed"
        )
        
        col_a, col_b, col_c = st.columns([1, 1, 4])
        with col_a:
            if st.button("▶ Execute", use_container_width=True):
                if command:
                    process_command(command)
                    st.rerun()
        
        with col_b:
            if st.button("👁 Look", use_container_width=True):
                process_command("look")
                st.rerun()
    else:
        if st.session_state.game_state['victory']:
            st.success("🎉 Congratulations! You won!")
        else:
            st.info("Game Over. Click 'New Game' to play again.")

with col2:
    st.markdown("### 🗺️ Map Hint")
    st.info("""
    The world contains:
    - 8 interconnected rooms
    - 6 items to discover
    - 1 helpful NPC
    - Multiple puzzles
    
    Find the Crystal of Eternity to win!
    """)
