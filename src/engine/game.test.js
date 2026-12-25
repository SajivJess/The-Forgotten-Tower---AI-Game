import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CommandParser } from '../parser/CommandParser.js';
import { GameEngine } from './GameEngine.js';
import { GameMaster } from '../ai/GameMaster.js';

const loadWorld = () => JSON.parse(readFileSync(new URL('../../data/world.json', import.meta.url), 'utf8'));

test('CommandParser handles movement aliases, filler words, and errors', () => {
  const parser = new CommandParser();

  const moveAlias = parser.parse('n');
  assert.equal(moveAlias.success, true);
  assert.equal(moveAlias.action, 'MOVE');
  assert.equal(moveAlias.target.value, 'north');

  const takeCmd = parser.parse('pick up the rusty key');
  assert.equal(takeCmd.success, true);
  assert.equal(takeCmd.action, 'TAKE');

  const emptyCmd = parser.parse('   ');
  assert.equal(emptyCmd.success, false);
});

test('GameEngine enforces locked rooms and supports full puzzle playthrough', () => {
  const engine = new GameEngine(loadWorld());
  const parser = new CommandParser();
  const run = (input) => engine.executeCommand(parser.parse(input, {
    room: engine.state.getCurrentRoom(),
    inventory: engine.state.player.inventory,
  }));

  assert.equal(engine.state.player.currentRoom, 'forest_entrance');
  // Cannot enter tower without rusty_key
  assert.equal(run('east').success, true);
  assert.equal(engine.state.player.currentRoom, 'tower_exterior');
  assert.equal(run('north').success, false);

  // Return to forest, gather rusty_key + silver_amulet, talk to hermit
  assert.equal(run('west').success, true);
  assert.equal(run('north').success, true);
  assert.equal(engine.state.player.currentRoom, 'dark_path');
  assert.equal(run('take rusty key').success, true);
  assert.equal(run('north').success, true);
  assert.equal(run('talk hermit').success, true);
  assert.equal(run('west').success, true);
  assert.equal(run('take silver amulet').success, true);

  // Unlock tower entrance and secret chamber via use commands
  assert.equal(run('east').success, true);
  assert.equal(run('south').success, true);
  assert.equal(run('south').success, true);
  assert.equal(run('east').success, true);
  assert.equal(run('use rusty key').success, true);
  assert.equal(engine.state.world.rooms.get('tower_entrance').locked, false);
  assert.equal(run('north').success, true);
  assert.equal(engine.state.player.currentRoom, 'tower_entrance');

  assert.equal(run('up').success, true);
  assert.equal(engine.state.player.currentRoom, 'tower_library');
  assert.equal(run('use silver amulet').success, true);
  assert.equal(engine.state.world.rooms.get('secret_chamber').locked, false);
  assert.equal(run('east').success, true);
  assert.equal(engine.state.player.currentRoom, 'secret_chamber');

  assert.equal(run('take magic crystal').success, true);
  assert.ok(engine.state.player.inventory.includes('magic_crystal'));
});

test('GameMaster tracks actions and triggers hints after threshold failures', () => {
  const engine = new GameEngine(loadWorld());
  const parser = new CommandParser();
  const gm = new GameMaster(engine);

  const cmd = parser.parse('go north');
  const blocked = { success: false, message: 'Blocked', state: 'blocked' };

  gm.difficulty.lastHintTime = 0;
  let enhanced;
  for (let i = 0; i < 3; i++) {
    enhanced = gm.processAction(cmd, blocked);
  }
  assert.ok(enhanced.ai.hint && enhanced.ai.hint.length > 0);
  const stats = gm.getStatistics();
  assert.equal(stats.totalCommands, 3);
  assert.equal(stats.successRate, '0.0%');
});
