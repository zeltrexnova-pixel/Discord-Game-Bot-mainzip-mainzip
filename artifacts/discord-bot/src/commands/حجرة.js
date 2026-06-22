import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';
import { ensureUser, recordGameResult } from '../utils/database.js';

const games = new Map();

const CHOICES = { rock: '🪨 حجر', paper: '📄 ورقة', scissors: '✂️ مقص' };
const BEATS   = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
const EMOJI   = { rock: '🪨', paper: '📄', scissors: '✂️' };

function lobbyEmbed(players) {
  return new EmbedBuilder()
    .setTitle('🪨 حجرة ورقة مقص')
    .setColor(0x5865F2)
    .setDescription(
      '**طريقة اللعب:**\n' +
      '> يتم اختيار اللاعبين عشوائياً للمنافسة\n' +
      '> الخاسر يُطرد، الفائز يكمل\n' +
      '> **عند التعادل → تُعاد الجولة بين المتعادلَين!**\n' +
      '> آخر لاعب يفوز بـ **1 نقطة**\n\n' +
      `**👥 اللاعبون: (${players.length}/20)**\n` +
      (players.length > 0 ? players.map((p, i) => `\`${i + 1}\` ${p.username}`).join('\n') : '> لا يوجد لاعبون بعد')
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
      new ButtonBuilder().setCustomId('hjr_join').setLabel('✚ انضمام').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('hjr_leave').setLabel('↩ انسحاب').setStyle(ButtonStyle.Danger),
    );

    const sentMsg = await message.channel.send({ embeds: [lobbyEmbed(game.players)], components: [row] });

    const collector = sentMsg.createMessageComponentCollector({ time: 21_000 });
    collector.on('collect', async i => {
      const g = games.get(channelId);
      if (!g || g.phase !== 'lobby') return i.deferUpdate();
      if (i.customId === 'hjr_join') {
        if (g.players.find(p => p.id === i.user.id))
          return i.reply({ content: '**❌ أنت موجود!**', ephemeral: true });
        if (g.players.length >= 20)
          return i.reply({ content: '**❌ اكتمل العدد!**', ephemeral: true });
        ensureUser(i.user.id, message.guild.id, i.user.username);
        const name = i.member?.displayName || i.user.username;
        g.players.push({ id: i.user.id, username: name });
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
        return sentMsg.edit({ embeds: [], components: [], content: '**❌ يحتاج لاعبان على الأقل!**' });
      }
      g.phase = 'playing';
      await sentMsg.edit({ components: [], embeds: [lobbyEmbed(g.players)] });
      await runRPS(message.channel, g, channelId);
    }, 21_000);
  }
};

// ── Collect choices from a specific list of players ──
async function collectChoices(channel, players) {
  const ids = new Set(players.map(p => p.id));
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('rps_rock').setLabel('🪨 حجر').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('rps_paper').setLabel('📄 ورقة').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('rps_scissors').setLabel('✂️ مقص').setStyle(ButtonStyle.Danger),
  );

  const msg = await channel.send({
    embeds: [
      new EmbedBuilder()
        .setColor(0x5865F2)
        .setDescription(
          `**🎮 اختاروا سلاحكم! (15 ثانية)**\n` +
          players.map(p => `<@${p.id}>`).join(' ')
        )
    ],
    components: [row],
  });

  const choices = {};
  const coll = msg.createMessageComponentCollector({
    filter: i => ids.has(i.user.id),
    time: 15_000,
  });
  coll.on('collect', async i => {
    choices[i.user.id] = i.customId.replace('rps_', '');
    await i.reply({ content: `**✅ اخترت ${CHOICES[choices[i.user.id]]}!**`, ephemeral: true });
    if (Object.keys(choices).length >= players.length) coll.stop('done');
  });

  await sleep(15_000);
  coll.stop();
  await msg.edit({ components: [] });

  // Assign random choice for non-responders
  for (const p of players) {
    if (!choices[p.id]) {
      const keys = Object.keys(CHOICES);
      choices[p.id] = keys[Math.floor(Math.random() * keys.length)];
    }
  }

  return choices;
}

// ── Play a single duel between 2 players, loop on tie ──
async function playDuel(channel, p1, p2) {
  let tieCount = 0;
  while (true) {
    if (tieCount > 0) {
      await channel.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0xF39C12)
            .setDescription(`**🔁 تعادل مرة ${tieCount}! <@${p1.id}> و <@${p2.id}> — أعيدوا الاختيار!**`)
        ]
      });
      await sleep(1000);
    }

    const choices = await collectChoices(channel, [p1, p2]);
    const c1 = choices[p1.id];
    const c2 = choices[p2.id];

    if (c1 === c2) {
      tieCount++;
      await channel.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0xF39C12)
            .setDescription(
              `**🤝 تعادل!**\n` +
              `<@${p1.id}> ${EMOJI[c1]}  vs  ${EMOJI[c2]} <@${p2.id}>\n` +
              `*كلاهما اختار ${CHOICES[c1]}!*`
            )
        ]
      });
      continue;
    }

    const winner = BEATS[c1] === c2 ? p1 : p2;
    const loser  = winner.id === p1.id ? p2 : p1;
    const wChoice = winner.id === p1.id ? c1 : c2;
    const lChoice = loser.id === p1.id ? c1 : c2;

    await channel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(0x2ECC71)
          .setDescription(
            `**${EMOJI[c1]} <@${p1.id}> vs <@${p2.id}> ${EMOJI[c2]}**\n` +
            `\n🏆 فاز **<@${winner.id}>** بـ ${CHOICES[wChoice]} على ${CHOICES[lChoice]}!`
          )
      ]
    });

    return { winner, loser };
  }
}

// ── Main game loop ──
async function runRPS(channel, game, channelId) {
  let remaining = [...game.players];
  let roundNum = 1;

  while (remaining.length > 1) {
    const shuffled = [...remaining].sort(() => Math.random() - 0.5);

    await channel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(0x5865F2)
          .setTitle(`🪨 الجولة ${roundNum}`)
          .setDescription(
            `**المشاركون:**\n${shuffled.map(p => `<@${p.id}>`).join('  ')}` +
            (shuffled.length % 2 !== 0 ? `\n\n⚡ <@${shuffled[shuffled.length - 1].id}> تخطى مباشرة للجولة القادمة!` : '')
          )
      ]
    });

    await sleep(1500);
    const nextRound = [];

    for (let i = 0; i < shuffled.length; i += 2) {
      const p1 = shuffled[i];
      const p2 = shuffled[i + 1];
      if (!p2) { nextRound.push(p1); continue; }

      const { winner, loser } = await playDuel(channel, p1, p2);
      recordGameResult(loser.id, channel.guild.id, 'حجرة ورقة مقص', 'loss', 0);
      nextRound.push(winner);
    }

    remaining = nextRound;
    roundNum++;
    await sleep(2000);
  }

  games.delete(channelId);
  if (remaining.length === 1) {
    const winner = remaining[0];
    recordGameResult(winner.id, channel.guild.id, 'حجرة ورقة مقص', 'win', 1);
    await channel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(0xF1C40F)
          .setTitle('🏆 الفائز!')
          .setDescription(
            `## 🎉 <@${winner.id}>\n` +
            `**${winner.username}** فاز بلعبة حجرة ورقة مقص!\n💰 **+1 نقطة**`
          )
          .setFooter({ text: 'مبروك! 🎊' })
      ]
    });
  }
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
