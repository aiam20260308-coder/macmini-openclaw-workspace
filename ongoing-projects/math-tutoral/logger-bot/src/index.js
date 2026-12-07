const { Client, GatewayIntentBits, Collection } = require('discord.js');
const fs = require('fs');
const path = require('path');

// Configuration — token loaded from .env/.bot-token file
const TOKEN_FILE = path.join(__dirname, '..', '.env', '.bot-token');
let TOKEN;
try {
  TOKEN = fs.readFileSync(TOKEN_FILE, 'utf8').trim();
  if (!TOKEN) {
    console.error('ERROR: Token file is empty:', TOKEN_FILE);
    process.exit(1);
  }
  console.log('Token loaded from:', TOKEN_FILE);
} catch (error) {
  console.error('ERROR: Could not read token file:', TOKEN_FILE);
  console.error('Error:', error.message);
  process.exit(1);
}
const LOG_DIR = path.join(__dirname, '..', 'logs');
const VOICE_LOG_FILE = path.join(LOG_DIR, 'voice-activity.log');

// Ensure log directory exists
if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

// Helper: write to log file
function writeLog(message) {
  const timestamp = new Date().toISOString();
  const logEntry = `[${timestamp}] ${message}\n`;
  fs.appendFileSync(VOICE_LOG_FILE, logEntry, 'utf8');
  console.log(logEntry.trim());
}

// Create Discord client with required intents
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates, // Tracks who joins/leaves/moves in voice channels
  ],
});

// Store server names for reference
client.guildsCache = new Collection();

// Ready event
client.once('ready', (c) => {
  console.log(`LoggerBot v1.0 ready as ${c.user.tag}`);
  writeLog(`LoggerBot started - tracking voice activity for ${c.guilds.cache.size} guild(s)`);
});

// Track voice state changes
client.on('voiceStateUpdate', (oldState, newState) => {
  const user = newState.member?.user;
  if (!user) return;

  // User joined a voice channel
  if (!oldState.channelId && newState.channelId) {
    const channel = newState.channel;
    const guild = newState.guild;
    writeLog(`JOIN: ${user.tag} (${user.id}) entered "${channel.name}" in ${guild.name}`);
    return;
  }

  // User left a voice channel
  if (oldState.channelId && !newState.channelId) {
    const channel = oldState.channel;
    const guild = oldState.guild;
    writeLog(`LEAVE: ${user.tag} (${user.id}) left "${channel.name}" in ${guild.name}`);
    return;
  }

  // User moved between channels (or muted/deafened, etc.)
  if (oldState.channelId && newState.channelId) {
    const oldChannel = oldState.channel;
    const newChannel = newState.channel;
    const guild = newState.guild;

    if (oldChannel.id !== newChannel.id) {
      writeLog(`MOVE: ${user.tag} (${user.id}) moved from "${oldChannel.name}" to "${newChannel.name}" in ${guild.name}`);
    } else {
      // Track mute/deafen/toggle changes
      const changes = [];
      if (oldState.mute !== newState.mute) changes.push(`mute:${newState.mute}`);
      if (oldState.selfMute !== newState.selfMute) changes.push(`selfMute:${newState.selfMute}`);
      if (oldState.deaf !== newState.deaf) changes.push(`deaf:${newState.deaf}`);
      if (oldState.selfDeaf !== newState.selfDeaf) changes.push(`selfDeaf:${newState.selfDeaf}`);
      if (oldState.streaming !== newState.streaming) changes.push(`streaming:${newState.streaming}`);
      if (oldState.selfVideo !== newState.selfVideo) changes.push(`video:${newState.selfVideo}`);
      if (oldState.requestedToSpeak !== newState.requestedToSpeak) changes.push(`requestSpeak:${newState.requestedToSpeak}`);

      if (changes.length > 0) {
        writeLog(`TOGGLE: ${user.tag} (${user.id}) ${changes.join(', ')} in "${newChannel.name}" (${guild.name})`);
      }
    }
  }
});

// Handle errors gracefully
client.on('error', (error) => {
  writeLog(`ERROR: ${error.message}`);
});

client.on('warn', (warning) => {
  writeLog(`WARN: ${warning}`);
});

// Login
client.login(TOKEN).catch((error) => {
  console.error('Failed to login:', error.message);
  writeLog(`LOGIN FAILED: ${error.message}`);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGINT', () => {
  writeLog('LoggerBot shutting down (SIGINT)');
  client.destroy();
  process.exit(0);
});

process.on('SIGTERM', () => {
  writeLog('LoggerBot shutting down (SIGTERM)');
  client.destroy();
  process.exit(0);
});
