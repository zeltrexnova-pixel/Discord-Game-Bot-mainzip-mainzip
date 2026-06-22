import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';
import { ensureUser, recordGameResult } from '../utils/database.js';

const games = new Map();
const EMPTY = '⬜', X = '❌', O = '⭕';
const WIN_CONDS = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

function checkWin(board, mark) {
  return WIN_CONDS.some(([a,b,c]) => board[a]===mark && board[b]===mark && board[c]===mark);
}

function boardComponents(board, disabled=false) {
  const rows = [];
  for (let r=0; r<3; r++) {
    const row = new ActionRowBuilder();
    for (let c=0; c<3; c++) {
      const i = r*3+c;
      row.addComponents(
        new ButtonBuilder()
          .setCustomId(`xo_cell_${i}`)
          .setLabel(board[i] === EMPTY ? '‎ ' : board[i] === X ? '❌' : '⭕')
          .setStyle(board[i] === X ? ButtonStyle.Danger : board[i] === O ? ButtonStyle.Primary : ButtonStyle.Secondary)
          .setDisabled(disabled || board[i] !== EMPTY)
      );
    }
    rows.push(row);
  }
  return rows;
}

// Lobby embed stays as embed (join/leave buttons)
function lobbyEmbed(players) {
  return new EmbedBuilder()
    .setTitle('❌⭕ XO')
    .setColor(0x2B2D31)
    .setDescription(
      '**طريقة اللعب:**\n' +
      '1- شارك في اللعبة بالضغط على الزر أدناه\n' +
      '2- سيتم اختيار اللاعبين بشكل عشوائي للمنافسة\n' +
      '3- الخاسر يُطرد، الفائز يكمل حتى النهاية\n' +
      '4- آخر لاعب يبقى يفوز بـ **1 نقطة!**\n\n' +
      `**اللاعبون المشاركون: (${players.length}/20)**`
    )
    .setFooter({ text: 'ستبدأ اللعبة بعد 27 ثانية' });
}

export default {
  name: 'xo',
  aliases: ['اكس او'],
  cooldown: 5,

  async execute(message, args, client) {
    const channelId = message.channel.id;
    if (games.has(channelId)) return message.reply('**❌ يوجد لعبة نشطة!**');

    const game = { players: [], phase: 'lobby' };
    games.set(channelId, game);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('xo_join').setLabel('دخول إلى اللعبة').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('xo_leave').setLabel('اخرج من اللعبة').setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId('xo_store').setLabel('⚡ متجر اللعبة').setStyle(ButtonStyle.Primary),
    );

    const sentMsg = await message.channel.send({ embeds: [lobbyEmbed(game.players)], components: [row] });

    const collector = sentMsg.createMessageComponentCollector({ time: 90_000 });
    collector.on('collect', async i => {
      const g = games.get(channelId);
      if (!g || g.phase !== 'lobby') return i.deferUpdate();
      if (i.customId === 'xo_store') return i.reply({ content: '**🏪 متجر قريباً!**', ephemeral: true });
      if (i.customId === 'xo_join') {
        if (g.players.find(p => p.id === i.user.id)) return i.reply({ content: '**❌ أنت موجود بالفعل!**', ephemeral: true });
        if (g.players.length >= 20) return i.reply({ content: '**❌ اللعبة ممتلئة!**', ephemeral: true });
        ensureUser(i.user.id, message.guild.id, i.user.username);
        g.players.push({ id: i.user.id, username: i.user.username });
        return i.update({ embeds: [lobbyEmbed(g.players)], components: [row] });
      }
      if (i.customId === 'xo_leave') {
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
        return sentMsg.edit({ embeds: [], components: [], content: '**❌ لم يكن هناك لاعبون كافيون.**' });
      }
      g.phase = 'playing';
      await sentMsg.edit({ components: [], embeds: [lobbyEmbed(g.players)] });
      await runXOTournament(message.channel, g, channelId);
    }, 27_000);
  }
};

async function runXOTournament(channel, game, channelId) {
  let remaining = [...game.players];

  while (remaining.length > 1) {
    const shuffled = remaining.sort(() => Math.random() - 0.5);
    const nextRound = [];

    for (let i = 0; i < shuffled.length; i += 2) {
      const p1 = shuffled[i], p2 = shuffled[i + 1];
      if (!p2) { nextRound.push(p1); continue; }
      const winner = await playXOMatch(channel, p1, p2);
      nextRound.push(winner);
      const loser = winner.id === p1.id ? p2 : p1;
      recordGameResult(loser.id, channel.guild.id, 'XO', 'loss', 0);
      await sleep(1500);
    }
    remaining = nextRound;
  }

  games.delete(channelId);
  if (remaining.length === 1) {
    recordGameResult(remaining[0].id, channel.guild.id, 'XO', 'win', 1);
    await channel.send(`**👑 بطل XO!\n🎉 الفائز: <@${remaining[0].id}>!\n🏆 +1 نقطة**`);
  }
}

async function playXOMatch(channel, p1, p2) {
  const board = Array(9).fill(EMPTY);

  const matchMsg = await channel.send({
    content: `**❌⭕ مباراة: <@${p1.id}> (❌) ضد <@${p2.id}> (⭕)\nدور: <@${p1.id}>**`,
    components: boardComponents(board),
  });

  return new Promise(resolve => {
    const collector = matchMsg.createMessageComponentCollector({ time: 120_000 });
    let currentPlayer = p1, currentMark = X;

    collector.on('collect', async i => {
      if (i.user.id !== currentPlayer.id) return i.reply({ content: '**❌ مو دورك!**', ephemeral: true });
      const idx = parseInt(i.customId.replace('xo_cell_', ''));
      if (board[idx] !== EMPTY) return i.deferUpdate();
      board[idx] = currentMark;

      if (checkWin(board, currentMark)) {
        collector.stop('done');
        await i.update({
          content: `**🎉 فاز ${currentPlayer.username}! <@${currentPlayer.id}> ✅**`,
          components: boardComponents(board, true),
        });
        return resolve(currentPlayer);
      }

      if (!board.includes(EMPTY)) {
        collector.stop('done');
        await i.update({ content: `**🤝 تعادل بين <@${p1.id}> و <@${p2.id}>!**`, components: boardComponents(board, true) });
        return resolve(Math.random() < 0.5 ? p1 : p2);
      }

      currentPlayer = currentPlayer.id === p1.id ? p2 : p1;
      currentMark = currentMark === X ? O : X;
      await i.update({
        content: `**❌⭕ <@${p1.id}> (❌) ضد <@${p2.id}> (⭕)\nدور: <@${currentPlayer.id}>**`,
        components: boardComponents(board),
      });
    });

    collector.on('end', (_, reason) => {
      if (reason !== 'done') {
        matchMsg.edit({ components: boardComponents(board, true) }).catch(() => {});
        resolve(Math.random() < 0.5 ? p1 : p2);
      }
    });
  });
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
