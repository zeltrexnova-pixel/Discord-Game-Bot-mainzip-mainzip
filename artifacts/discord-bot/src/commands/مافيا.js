import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';
import { ensureUser, recordGameResult } from '../utils/database.js';

const games = new Map();

function lobbyEmbed(players) {
  return new EmbedBuilder()
    .setTitle('🔫 مافيا')
    .setColor(0x2B2D31)
    .setDescription(
      '**طريقة اللعب:**\n' +
      '1- شارك بالضغط على الزر أدناه\n' +
      '2- توزيع الأدوار: مافيا، طبيب، مواطنين\n' +
      '3- الليل: المافيا تختار ضحية، الطبيب يحمي أحداً\n' +
      '4- النهار: الجميع يصوت لطرد مشتبه به\n' +
      '5- المواطنون يفوزون بطرد المافيا، المافيا تفوز بمساواة العدد\n\n' +
      `**اللاعبون المشاركون: (${players.length}/15)**`
    )
    .setFooter({ text: 'ستبدأ اللعبة بعد 27 ثانية | يحتاج 4 لاعبين على الأقل' });
}

export default {
  name: 'مافيا',
  aliases: ['mafia'],
  cooldown: 5,

  async execute(message, args, client) {
    const channelId = message.channel.id;
    if (games.has(channelId)) return message.reply('**❌ يوجد لعبة نشطة!**');

    const game = { players: [], phase: 'lobby' };
    games.set(channelId, game);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('mafia_join').setLabel('دخول إلى اللعبة').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('mafia_leave').setLabel('اخرج من اللعبة').setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId('mafia_store').setLabel('⚡ متجر اللعبة').setStyle(ButtonStyle.Primary),
    );

    const sentMsg = await message.channel.send({ embeds: [lobbyEmbed(game.players)], components: [row] });

    const collector = sentMsg.createMessageComponentCollector({ time: 90_000 });
    collector.on('collect', async i => {
      const g = games.get(channelId);
      if (!g || g.phase !== 'lobby') return i.deferUpdate();
      if (i.customId === 'mafia_store') return i.reply({ content: '**🏪 قريباً!**', ephemeral: true });
      if (i.customId === 'mafia_join') {
        if (g.players.find(p => p.id === i.user.id)) return i.reply({ content: '**❌ أنت موجود!**', ephemeral: true });
        if (g.players.length >= 15) return i.reply({ content: '**❌ ممتلئة!**', ephemeral: true });
        ensureUser(i.user.id, message.guild.id, i.user.username);
        g.players.push({ id: i.user.id, username: i.user.username, role: null, alive: true });
        return i.update({ embeds: [lobbyEmbed(g.players)], components: [row] });
      }
      if (i.customId === 'mafia_leave') {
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
      if (g.players.length < 4) {
        games.delete(channelId);
        return sentMsg.edit({ embeds: [], components: [], content: '**❌ يحتاج 4 لاعبين على الأقل.**' });
      }
      g.phase = 'playing';
      await sentMsg.edit({ components: [], embeds: [lobbyEmbed(g.players)] });
      await runMafia(message.channel, g, channelId);
    }, 27_000);
  }
};

async function runMafia(channel, game, channelId) {
  const players = game.players;
  const total = players.length;
  const mafiaCount = Math.max(1, Math.floor(total / 4));
  const shuffled = [...players].sort(() => Math.random() - 0.5);
  shuffled.forEach((p, i) => {
    p.role = i < mafiaCount ? 'مافيا' : i === mafiaCount ? 'طبيب' : 'مواطن';
  });

  // Send roles via DM
  for (const p of players) {
    const emoji = p.role === 'مافيا' ? '🔫' : p.role === 'طبيب' ? '💊' : '👤';
    try {
      const user = await channel.client.users.fetch(p.id);
      await user.send(`**${emoji} دورك في مافيا: ${p.role}**`);
    } catch { /* DMs closed */ }
  }

  await channel.send(`**🌙 الليل بدأ... تم إرسال الأدوار في الرسائل الخاصة!\nالأدوار — مافيا: ${mafiaCount} | طبيب: 1 | مواطنين: ${total - mafiaCount - 1}**`);

  let round = 1;
  while (true) {
    const alive = players.filter(p => p.alive);
    const mafias = alive.filter(p => p.role === 'مافيا');
    const citizens = alive.filter(p => p.role !== 'مافيا');

    if (mafias.length === 0) {
      games.delete(channelId);
      citizens.forEach(p => recordGameResult(p.id, channel.guild.id, 'مافيا', 'win', 1));
      return channel.send(`**🏆 المواطنون فازوا! تم القضاء على المافيا!\nالفائزون: ${citizens.map(p => `<@${p.id}>`).join(' ')}**`);
    }
    if (mafias.length >= citizens.length) {
      games.delete(channelId);
      mafias.forEach(p => recordGameResult(p.id, channel.guild.id, 'مافيا', 'win', 1));
      return channel.send(`**🔫 المافيا فازت! تسيطر على المدينة!\nالمافيا: ${mafias.map(p => `<@${p.id}>`).join(' ')}**`);
    }

    await channel.send(`**🌙 الليلة ${round} — المافيا تختار ضحية...**`);
    await sleep(4000);

    const killTarget = citizens[Math.floor(Math.random() * citizens.length)];
    const doctor = alive.find(p => p.role === 'طبيب');
    const protect = doctor ? alive[Math.floor(Math.random() * alive.length)] : null;

    if (protect && protect.id === killTarget.id) {
      await channel.send(`**☀️ النهار ${round} — الطبيب أنقذ أحدهم الليلة! لم يمت أحد.**`);
    } else {
      killTarget.alive = false;
      await channel.send(`**☀️ النهار ${round} — <@${killTarget.id}> وجد ميتاً! كان ${killTarget.role}.**`);
    }

    // Day vote
    const stillAlive = players.filter(p => p.alive);
    const voteRow = new ActionRowBuilder().addComponents(
      stillAlive.slice(0, 5).map(p =>
        new ButtonBuilder().setCustomId(`vote_${p.id}`).setLabel(p.username).setStyle(ButtonStyle.Primary)
      )
    );
    const voteMsg = await channel.send({
      content: `**🗳️ صوّتوا لطرد المشتبه به! (20 ثانية)\nالأحياء: ${stillAlive.map(p => `<@${p.id}>`).join(' ')}**`,
      components: [voteRow],
    });

    const votes = {};
    const voteColl = voteMsg.createMessageComponentCollector({ time: 20_000 });
    voteColl.on('collect', async i => {
      if (!players.find(p => p.id === i.user.id && p.alive)) return i.reply({ content: '**❌ لست في اللعبة!**', ephemeral: true });
      votes[i.user.id] = i.customId.replace('vote_', '');
      await i.reply({ content: '**✅ تم تسجيل صوتك!**', ephemeral: true });
    });

    await sleep(20_000);
    voteColl.stop();
    await voteMsg.edit({ components: [] });

    const voteCounts = {};
    Object.values(votes).forEach(id => { voteCounts[id] = (voteCounts[id] || 0) + 1; });
    const sorted = Object.entries(voteCounts).sort((a, b) => b[1] - a[1]);
    if (sorted.length > 0) {
      const ejected = players.find(p => p.id === sorted[0][0]);
      if (ejected) {
        ejected.alive = false;
        await channel.send(`**🗳️ تم طرد <@${ejected.id}>! كان ${ejected.role}.**`);
      }
    } else {
      await channel.send('**⚠️ لم يصوت أحد هذه الجولة!**');
    }

    round++;
    await sleep(3000);
  }
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
