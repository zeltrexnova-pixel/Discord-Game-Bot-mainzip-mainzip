import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';
import { ensureUser, recordGameResult } from '../utils/database.js';

const games = new Map();
const CHOICES = { rock: '🪨 حجر', paper: '📄 ورقة', scissors: '✂️ مقص' };
const BEATS = { rock: 'scissors', paper: 'rock', scissors: 'paper' };

function lobbyEmbed(players) {
  return new EmbedBuilder()
    .setTitle('🪨 حجرة ورقة مقص')
    .setColor(0x2B2D31)
    .setDescription(
      '**طريقة اللعب:**\n' +
      '1- شارك بالضغط على الزر أدناه\n' +
      '2- يتم اختيار اللاعبين عشوائياً للمنافسة\n' +
      '3- الخاسر يُطرد، الفائز يكمل\n' +
      '4- آخر لاعب يفوز بـ **1 نقطة!**\n\n' +
      `**اللاعبون المشاركون: (${players.length}/20)**`
    )
    .setFooter({ text: 'ستبدأ اللعبة بعد 21 ثانية' });
}

export default {
  name: 'حجرة',
  aliases: ['rps', 'حجر'],
  cooldown: 5,

  async execute(message, args, client) {
    const channelId = message.channel.id;
    if (games.has(channelId)) return message.reply('**❌ يوجد لعبة نشطة!**');

    const game = { players: [], phase: 'lobby' };
    games.set(channelId, game);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('hjr_join').setLabel('دخول إلى اللعبة').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('hjr_leave').setLabel('اخرج من اللعبة').setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId('hjr_store').setLabel('⚡ متجر اللعبة').setStyle(ButtonStyle.Primary),
    );

    const sentMsg = await message.channel.send({ embeds: [lobbyEmbed(game.players)], components: [row] });

    const collector = sentMsg.createMessageComponentCollector({ time: 90_000 });
    collector.on('collect', async i => {
      const g = games.get(channelId);
      if (!g || g.phase !== 'lobby') return i.deferUpdate();
      if (i.customId === 'hjr_store') return i.reply({ content: '**🏪 قريباً!**', ephemeral: true });
      if (i.customId === 'hjr_join') {
        if (g.players.find(p => p.id === i.user.id)) return i.reply({ content: '**❌ أنت موجود!**', ephemeral: true });
        ensureUser(i.user.id, message.guild.id, i.user.username);
        g.players.push({ id: i.user.id, username: i.user.username });
        return i.update({ embeds: [lobbyEmbed(g.players)], components: [row] });
      }
      if (i.customId === 'hjr_leave') {
        const idx = g.players.findIndex(p => p.id === i.user.id);
        if (idx === -1) return i.reply({ content: '**❌ لست في اللعبة!**', ephemeral: true });
        g.players.splice(idx, 1);
        return i.update({ embeds: [lobbyEmbed(g.players)], components: [row] });
      }
    });

    setTimeout(async () => {
      const g = games.get(channelId);
      if (!g || g.phase !== 'lobby') return;
      collector.stop();
      if (g.players.length < 2) {
        games.delete(channelId);
        return sentMsg.edit({ embeds: [], components: [], content: '**❌ يحتاج لاعبين أكثر!**' });
      }
      g.phase = 'playing';
      await sentMsg.edit({ components: [], embeds: [lobbyEmbed(g.players)] });
      await runRPS(message.channel, g, channelId);
    }, 21_000);
  }
};

async function runRPS(channel, game, channelId) {
  let remaining = [...game.players];

  while (remaining.length > 1) {
    const shuffled = remaining.sort(() => Math.random() - 0.5);
    const nextRound = [];

    const choiceRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('rps_rock').setLabel('🪨 حجر').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('rps_paper').setLabel('📄 ورقة').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('rps_scissors').setLabel('✂️ مقص').setStyle(ButtonStyle.Secondary),
    );

    const roundMsg = await channel.send({
      content: `**🪨 حجرة ورقة مقص — اختاروا سلاحكم! (15 ثانية)**\n${remaining.map(p => `<@${p.id}>`).join(' ')}`,
      components: [choiceRow],
    });

    const playerChoices = {};
    const coll = roundMsg.createMessageComponentCollector({
      filter: i => remaining.find(p => p.id === i.user.id),
      time: 15_000,
    });
    coll.on('collect', async i => {
      playerChoices[i.user.id] = i.customId.replace('rps_', '');
      await i.reply({ content: `**✅ اخترت ${CHOICES[playerChoices[i.user.id]]}!**`, ephemeral: true });
      if (Object.keys(playerChoices).length >= remaining.length) coll.stop('done');
    });
    await sleep(15_000);
    coll.stop();
    await roundMsg.edit({ components: [] });

    for (const p of remaining) {
      if (!playerChoices[p.id]) {
        const keys = Object.keys(CHOICES);
        playerChoices[p.id] = keys[Math.floor(Math.random() * keys.length)];
      }
    }

    for (let i = 0; i < shuffled.length; i += 2) {
      const p1 = shuffled[i], p2 = shuffled[i + 1];
      if (!p2) { nextRound.push(p1); continue; }

      const c1 = playerChoices[p1.id], c2 = playerChoices[p2.id];
      let winner, loser;
      if (c1 === c2) { winner = Math.random() < 0.5 ? p1 : p2; loser = winner.id === p1.id ? p2 : p1; }
      else if (BEATS[c1] === c2) { winner = p1; loser = p2; }
      else { winner = p2; loser = p1; }

      nextRound.push(winner);
      recordGameResult(loser.id, channel.guild.id, 'حجرة ورقة مقص', 'loss', 0);
      await channel.send(`**<@${p1.id}> ${CHOICES[c1]} vs <@${p2.id}> ${CHOICES[c2]}\n✅ فاز: <@${winner.id}>**`);
    }

    remaining = nextRound;
    await sleep(2000);
  }

  games.delete(channelId);
  if (remaining.length === 1) {
    recordGameResult(remaining[0].id, channel.guild.id, 'حجرة ورقة مقص', 'win', 1);
    await channel.send(`**🪨 الفائز!\n🎉 <@${remaining[0].id}> فاز! +1 نقطة 🏆**`);
  }
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
