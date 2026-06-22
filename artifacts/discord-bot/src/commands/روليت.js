import {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, AttachmentBuilder, EmbedBuilder
} from 'discord.js';
import { ensureUser, addPoints } from '../utils/database.js';
import { generateSpinningWheelGif } from '../utils/imageGen.js';

const games = new Map();
const LOBBY_DURATION = 30_000;

function buildJoinRow() {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('روليت_عشوائي').setLabel('✚  انضمام').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('روليت_خروج').setLabel('↩  انسحاب').setStyle(ButtonStyle.Danger),
  );
}

function buildLobbyEmbed(game, secondsLeft) {
  const playerList = game.players.length > 0
    ? game.players.map((p, i) => `\`${i + 1}\` ${p.username}`).join('\n')
    : '> لا يوجد لاعبون بعد';

  return new EmbedBuilder()
    .setTitle('🎡 روليت — انتظار اللاعبين')
    .setColor(0x9B59B6)
    .setDescription(
      `**👥 اللاعبون: ${game.players.length}/20**\n` +
      `**⏱ تبدأ خلال: ${secondsLeft} ثانية**\n\n` +
      playerList
    )
    .setFooter({ text: 'اضغط ✚ للانضمام — يحتاج لاعبان على الأقل' });
}

export default {
  name: 'روليت',
  aliases: ['roulette'],
  cooldown: 5,

  async execute(message, args, client) {
    const channelId = message.channel.id;
    if (games.has(channelId)) return message.reply('**❌ يوجد لعبة روليت نشطة بالفعل!**');

    const game = { players: [], eliminated: [], phase: 'lobby', round: 1 };
    games.set(channelId, game);

    const lobbyMsg = await message.channel.send({
      embeds: [buildLobbyEmbed(game, 30)],
      components: [buildJoinRow()],
    });

    const startTime    = Date.now();
    const tickInterval = setInterval(() => {
      const elapsed   = Date.now() - startTime;
      const remaining = Math.max(0, Math.round((LOBBY_DURATION - elapsed) / 1000));
      const g = games.get(channelId);
      if (!g || g.phase !== 'lobby') return clearInterval(tickInterval);
      lobbyMsg.edit({ embeds: [buildLobbyEmbed(g, remaining)] }).catch(() => {});
    }, 5000);

    const collector = lobbyMsg.createMessageComponentCollector({ time: LOBBY_DURATION + 2000 });
    collector.on('collect', async i => {
      const g = games.get(channelId);
      if (!g || g.phase !== 'lobby') return i.deferUpdate();
      const remaining = Math.max(0, Math.round((LOBBY_DURATION - (Date.now() - startTime)) / 1000));

      if (i.customId === 'روليت_خروج') {
        const idx = g.players.findIndex(p => p.id === i.user.id);
        if (idx === -1) return i.reply({ content: '**❌ أنت لست في اللعبة!**', ephemeral: true });
        g.players.splice(idx, 1);
        return i.update({ embeds: [buildLobbyEmbed(g, remaining)] });
      }

      if (i.customId === 'روليت_عشوائي') {
        if (g.players.find(p => p.id === i.user.id))
          return i.reply({ content: '**❌ أنت موجود بالفعل!**', ephemeral: true });
        if (g.players.length >= 20)
          return i.reply({ content: '**❌ اكتمل عدد اللاعبين (20)!**', ephemeral: true });
        ensureUser(i.user.id, message.guild.id, i.user.username);
        const displayName = i.member?.displayName || i.user.username;
        g.players.push({ id: i.user.id, username: displayName });
        return i.update({ embeds: [buildLobbyEmbed(g, remaining)] });
      }
    });

    setTimeout(async () => {
      clearInterval(tickInterval);
      const g = games.get(channelId);
      if (!g || g.phase !== 'lobby') return;
      collector.stop();

      if (g.players.length < 2) {
        games.delete(channelId);
        return lobbyMsg.edit({
          embeds: [],
          content: '**❌ لم يكن هناك لاعبون كافيون (يلزم لاعبان على الأقل).**',
          components: [],
        });
      }

      g.phase = 'playing';
      await lobbyMsg.edit({
        embeds: [],
        content: `**🎡 انتهى وقت التسجيل! اللاعبون: ${g.players.map(p => `<@${p.id}>`).join(' ')}**`,
        components: [],
      });
      await runRouletteGame(message, g, channelId, client);
    }, LOBBY_DURATION);
  }
};

// ── Spin wheel → send GIF → send stopped PNG ──
async function spinWheelAndReveal(channel, players, winnerIdx) {
  let gifBuf, stoppedBuf, gifDuration;
  try {
    const result = await generateSpinningWheelGif(players.map(p => p.username), winnerIdx);
    gifBuf      = result.gifBuffer;
    stoppedBuf  = result.stoppedImageBuffer;
    gifDuration = result.totalDurationMs;
  } catch (e) {
    console.error('Wheel GIF error:', e.message);
    return;
  }

  const spinMsg = await channel.send({
    content: '**🎡 العجلة تدور...**',
    files: [new AttachmentBuilder(Buffer.from(gifBuf), { name: 'wheel_spin.gif' })],
  });

  await sleep(Math.min(gifDuration + 500, 9500));
  try { await spinMsg.delete(); } catch { /* ignore */ }

  await channel.send({
    content: `**🎯 توقفت العجلة على: <@${players[winnerIdx].id}>!**`,
    files: [new AttachmentBuilder(stoppedBuf, { name: 'wheel_stopped.png' })],
  });
}

// ── Winner announcement embed ──
async function sendWinnerEmbed(channel, guild, winner) {
  let avatarUrl = null;
  try {
    const member = await guild.members.fetch(winner.id);
    avatarUrl = member.user.displayAvatarURL({ extension: 'png', size: 256, forceStatic: true });
  } catch { /* ignored */ }

  const embed = new EmbedBuilder()
    .setTitle('🏆 الفائز!')
    .setColor(0xF1C40F)
    .setDescription(
      `## 🎉 <@${winner.id}>\n` +
      `**${winner.username}** فاز بلعبة الروليت!\n\n` +
      `💰 **+3 نقاط**`
    )
    .setFooter({ text: 'مبروك للفائز! 🎊' });

  if (avatarUrl) embed.setThumbnail(avatarUrl);

  await channel.send({ content: '@here', embeds: [embed] });
}

// ── Main game loop ──
async function runRouletteGame(message, game, channelId, client) {
  const channel = message.channel;

  while (game.players.length > 1) {
    const winnerIdx = Math.floor(Math.random() * game.players.length);
    const selected  = game.players[winnerIdx];

    await channel.send(
      `**🎡 الجولة ${game.round} — اللاعبون:** ${game.players.map(p => `<@${p.id}>`).join(' ')}`
    );

    await spinWheelAndReveal(channel, game.players, winnerIdx);
    await sleep(800);

    // Selected player chooses who to eliminate
    const others = game.players.filter(p => p.id !== selected.id);

    const rows = [];
    const chunks = chunkArray(others.slice(0, 10), 5);
    for (const chunk of chunks) {
      rows.push(
        new ActionRowBuilder().addComponents(
          chunk.map(p =>
            new ButtonBuilder()
              .setCustomId(`elim_${p.id}`)
              .setLabel(p.username.slice(0, 20))
              .setStyle(ButtonStyle.Danger)
          )
        )
      );
    }

    const elimMsg = await channel.send({
      content: `<@${selected.id}> **🎯 العجلة توقفت عليك!\nاختر من تطرد من اللعبة (15 ثانية)**`,
      components: rows,
    });

    let eliminated = null;
    try {
      const pick = await elimMsg.awaitMessageComponent({
        filter: i => i.user.id === selected.id,
        time: 15_000,
      });
      eliminated = others.find(p => `elim_${p.id}` === pick.customId);
      await pick.deferUpdate();
    } catch {
      eliminated = others[Math.floor(Math.random() * others.length)];
    }
    await elimMsg.edit({ components: [] });

    game.players = game.players.filter(p => p.id !== eliminated.id);
    game.round++;

    const elimEmbed = new EmbedBuilder()
      .setColor(0xE74C3C)
      .setDescription(
        `**❌ تم طرد <@${eliminated.id}>!**\n` +
        `**المتبقون (${game.players.length}):** ${game.players.map(p => `<@${p.id}>`).join(' ')}`
      );

    await channel.send({ embeds: [elimEmbed] });
    await sleep(3000);
  }

  if (game.players.length === 1) {
    const winner = game.players[0];
    addPoints(winner.id, channel.guild.id, 3);
    games.delete(channelId);
    await sendWinnerEmbed(channel, channel.guild, winner);
  }
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function chunkArray(arr, size) {
  const chunks = [];
  for (let i = 0; i < arr.length; i += size) chunks.push(arr.slice(i, i + size));
  return chunks;
}
