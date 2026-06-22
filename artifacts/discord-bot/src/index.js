import { Client, GatewayIntentBits, ActivityType, Collection } from 'discord.js';
import { readdirSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import { dirname, join } from 'path';
import { initDatabase } from './utils/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PREFIX = '-';

// Commands that work WITHOUT the - prefix (admin commands)
const NO_PREFIX_CMDS = new Set(['حذف', 'اسكت', 'تكلم', 'سجن', 'اعفاء']);

export const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildModeration,
  ],
});

client.commands = new Collection();
client.cooldowns = new Collection();

initDatabase();

// Load commands
const commandsPath = join(__dirname, 'commands');
const commandFiles = readdirSync(commandsPath).filter(f => f.endsWith('.js'));
for (const file of commandFiles) {
  const mod = await import(pathToFileURL(join(commandsPath, file)).href);
  const cmd = mod.default;
  if (cmd && cmd.name) {
    client.commands.set(cmd.name, cmd);
    if (cmd.aliases) cmd.aliases.forEach(a => client.commands.set(a, cmd));
  }
}

async function runCommand(command, message, args) {
  if (!client.cooldowns.has(command.name)) client.cooldowns.set(command.name, new Collection());
  const timestamps = client.cooldowns.get(command.name);
  const cooldownAmount = (command.cooldown ?? 3) * 1000;
  const now = Date.now();
  if (timestamps.has(message.author.id)) {
    const expiration = timestamps.get(message.author.id) + cooldownAmount;
    if (now < expiration) {
      const left = ((expiration - now) / 1000).toFixed(1);
      return message.reply({ embeds: [{ color: 0xFF6B6B, description: `⏳ انتظر **${left}** ثانية قبل الاستخدام مجدداً.` }] });
    }
  }
  timestamps.set(message.author.id, now);
  setTimeout(() => timestamps.delete(message.author.id), cooldownAmount);

  try {
    await command.execute(message, args, client);
  } catch (err) {
    console.error(`[${command.name}] Error:`, err);
    message.reply({ embeds: [{ color: 0xFF6B6B, description: '❌ حدث خطأ أثناء تنفيذ الأمر.' }] }).catch(() => {});
  }
}

client.on('messageCreate', async message => {
  if (message.author.bot) return;

  const content = message.content.trim();

  // ── Flamingo reaction when bot is mentioned ──
  if (message.mentions.has(client.user)) {
    message.react('🦩').catch(() => {});
  }

  // ── Flamingo reaction for lone dot ──
  if (/^\.*$/.test(content) && content.length > 0) {
    message.react('🦩').catch(() => {});
    return;
  }

  // ── Prefixed commands (-أمر) ──
  if (content.startsWith(PREFIX)) {
    const args = content.slice(PREFIX.length).trim().split(/\s+/);
    const commandName = args.shift().toLowerCase();
    const command = client.commands.get(commandName);
    if (!command) return;
    await runCommand(command, message, args);
    return;
  }

  // ── No-prefix admin commands (حذف، اسكت، تكلم، سجن، اعفاء) ──
  const words = content.split(/\s+/);
  const firstWord = words[0];
  if (NO_PREFIX_CMDS.has(firstWord)) {
    const command = client.commands.get(firstWord);
    if (!command) return;
    const args = words.slice(1);
    await runCommand(command, message, args);
  }
});

client.once('ready', c => {
  console.log(`✅ البوت شغّال! ${c.user.tag}`);
  setActivity(c);
});

function setActivity(c) {
  try {
    c.user.setActivity('Juju', { type: ActivityType.Streaming, url: 'https://www.twitch.tv/juju' });
  } catch {}
}

client.on('disconnect', () => {
  console.warn('⚠️ البوت انقطع! جارٍ إعادة الاتصال...');
  reconnect();
});

client.on('error', err => {
  console.error('❌ خطأ في البوت:', err.message);
});

client.on('warn', info => {
  console.warn('⚠️', info);
});

client.on('shardDisconnect', (event, shardId) => {
  console.warn(`⚠️ Shard ${shardId} انقطع. كود: ${event.code}`);
});

client.on('shardError', (err, shardId) => {
  console.error(`❌ خطأ Shard ${shardId}:`, err.message);
});

client.on('shardReconnecting', shardId => {
  console.log(`🔄 Shard ${shardId} يعيد الاتصال...`);
});

client.on('shardResume', (shardId, replayedEvents) => {
  console.log(`✅ Shard ${shardId} عاد للاتصال. (${replayedEvents} events)`);
  setActivity(client);
});

process.on('uncaughtException', err => {
  console.error('🔥 uncaughtException:', err);
});

process.on('unhandledRejection', (reason) => {
  console.error('🔥 unhandledRejection:', reason);
});

process.on('SIGTERM', () => {
  console.log('📛 SIGTERM — البوت مستمر...');
});

process.on('SIGINT', () => {
  console.log('📛 SIGINT — البوت مستمر...');
});

function reconnect() {
  setTimeout(async () => {
    try {
      await client.login(process.env.DISCORD_TOKEN);
      console.log('✅ أعاد الاتصال بنجاح!');
    } catch (e) {
      console.error('❌ فشل إعادة الاتصال:', e.message);
      reconnect();
    }
  }, 5000);
}

setInterval(() => {
  if (!client.isReady()) {
    console.warn('💔 البوت غير متصل! جارٍ إعادة الاتصال...');
    reconnect();
  }
}, 30_000);

client.login(process.env.DISCORD_TOKEN);
