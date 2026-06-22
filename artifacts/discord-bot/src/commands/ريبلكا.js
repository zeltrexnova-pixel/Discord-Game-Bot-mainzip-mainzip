import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';
import { ensureUser, recordGameResult } from '../utils/database.js';

const games = new Map();
const CATEGORIES = ['اسم','حيوان','نبات','دولة','مدينة','طعام','لون','مهنة','جماد','فاكهة'];
const ARABIC_LETTERS = 'أبتثجحخدذرزسشصضطظعغفقكلمنهوي'.split('');

function lobbyEmbed(players) {
  return new EmbedBuilder()
    .setTitle('🔤 ريبلكا')
    .setColor(0x2B2D31)
    .setDescription(
      '**طريقة اللعب:**\n' +
      '1- شارك بالضغط على الزر أدناه\n' +
      '2- كل جولة: حرف عشوائي + تصنيف عشوائي\n' +
      '3- اللاعب المختار يكتب كلمة تبدأ بالحرف من التصنيف\n' +
      '4- أعلى نقاط في 5 جولات يفوز!\n\n' +
      `**اللاعبون المشاركون: (${players.length}/10)**`
    )
    .setFooter({ text: 'ستبدأ اللعبة بعد 27 ثانية' });
}

export default {
  name: 'ريبلكا',
  aliases: ['replika'],
  cooldown: 5,

  async execute(message, args, client) {
    const channelId = message.channel.id;
    if (games.has(channelId)) return message.reply('**❌ يوجد لعبة نشطة!**');

    const game = { players: [], phase: 'lobby' };
    games.set(channelId, game);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('rep_join').setLabel('دخول إلى اللعبة').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('rep_leave').setLabel('اخرج من اللعبة').setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId('rep_store').setLabel('⚡ متجر اللعبة').setStyle(ButtonStyle.Primary),
    );

    const sentMsg = await message.channel.send({ embeds: [lobbyEmbed(game.players)], components: [row] });

    const collector = sentMsg.createMessageComponentCollector({ time: 90_000 });
    collector.on('collect', async i => {
      const g = games.get(channelId);
      if (!g || g.phase !== 'lobby') return i.deferUpdate();
      if (i.customId === 'rep_store') return i.reply({ content: '**🏪 قريباً!**', ephemeral: true });
      if (i.customId === 'rep_join') {
        if (g.players.find(p => p.id === i.user.id)) return i.reply({ content: '**❌ أنت موجود!**', ephemeral: true });
        ensureUser(i.user.id, message.guild.id, i.user.username);
        g.players.push({ id: i.user.id, username: i.user.username, score: 0 });
        return i.update({ embeds: [lobbyEmbed(g.players)], components: [row] });
      }
      if (i.customId === 'rep_leave') {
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
      await runReplika(message.channel, g, channelId);
    }, 27_000);
  }
};

async function runReplika(channel, game, channelId) {
  const rounds = 5;
  for (let r = 1; r <= rounds; r++) {
    const letter = ARABIC_LETTERS[Math.floor(Math.random() * ARABIC_LETTERS.length)];
    const category = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
    const target = game.players[Math.floor(Math.random() * game.players.length)];

    await channel.send(
      `<@${target.id}> **الجولة ${r}/${rounds}\nالحرف: ${letter} | التصنيف: ${category}\nاكتب كلمة تبدأ بـ ${letter} من ${category}! (20 ثانية)**`
    );

    try {
      const collected = await channel.awaitMessages({
        filter: m => m.author.id === target.id,
        max: 1, time: 20_000, errors: ['time'],
      });
      const answer = collected.first().content.trim();
      if (answer.startsWith(letter) || answer.startsWith('ا')) {
        target.score = (target.score || 0) + 1;
        await channel.send(`**✅ <@${target.id}> أجاب: ${answer} — صح! (+1)**`);
      } else {
        await channel.send(`**❌ <@${target.id}> أجاب: ${answer} — الكلمة لا تبدأ بـ ${letter}!**`);
      }
    } catch {
      await channel.send(`**⏰ <@${target.id}> لم يجب في الوقت!**`);
    }
    await sleep(2000);
  }

  const sorted = [...game.players].sort((a, b) => (b.score || 0) - (a.score || 0));
  const winner = sorted[0];
  recordGameResult(winner.id, channel.guild.id, 'ريبلكا', 'win', 1);
  games.delete(channelId);

  const results = sorted.map((p, i) => `${i + 1}. <@${p.id}> — ${p.score || 0} نقطة`).join('\n');
  await channel.send(`**🔤 انتهت ريبلكا!\nالنتائج:\n${results}\n\n🏆 الفائز: <@${winner.id}>! +1 نقطة**`);
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
