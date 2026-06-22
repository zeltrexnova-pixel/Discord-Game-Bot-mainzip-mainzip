import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { ensureUser, recordGameResult } from '../utils/database.js';

const activeChannels = new Set();

export default {
  name: 'زر',
  aliases: ['button', 'btn'],
  cooldown: 5,

  async execute(message, args, client) {
    const channelId = message.channel.id;
    if (activeChannels.has(channelId)) return message.reply('**❌ يوجد لعبة نشطة!**');
    activeChannels.add(channelId);

    const greenPos = Math.floor(Math.random() * 9);

    function buildGrid(disabled = false, revealGreen = false) {
      const rows = [];
      for (let r = 0; r < 3; r++) {
        const row = new ActionRowBuilder();
        for (let c = 0; c < 3; c++) {
          const idx = r * 3 + c;
          const isGreen = idx === greenPos;
          row.addComponents(
            new ButtonBuilder()
              .setCustomId(`زر_${idx}`)
              .setLabel(revealGreen && isGreen ? '🟢' : '·')
              .setStyle(revealGreen && isGreen ? ButtonStyle.Success : ButtonStyle.Secondary)
              .setDisabled(disabled)
          );
        }
        rows.push(row);
      }
      return rows;
    }

    const msg = await message.channel.send({
      content: '**🟢 زر — أضغط على الزر الأخضر أول واحد! لديك 30 ثانية**',
      components: buildGrid(),
    });

    const collector = msg.createMessageComponentCollector({ time: 30_000, max: 1 });

    collector.on('collect', async i => {
      const chosen = parseInt(i.customId.replace('زر_', ''));
      const won = chosen === greenPos;
      ensureUser(i.user.id, message.guild.id, i.user.username);
      if (won) recordGameResult(i.user.id, message.guild.id, 'زر', 'win', 1);
      await i.update({
        content: won
          ? `**🟢 <@${i.user.id}> فاز! ضغط الزر الأخضر! +1 نقطة 🏆**`
          : `**❌ <@${i.user.id}> ضغط الزر الخاطئ!**`,
        components: buildGrid(true, true),
      });
      activeChannels.delete(channelId);
    });

    collector.on('end', (coll, reason) => {
      activeChannels.delete(channelId);
      if (reason === 'time') {
        msg.edit({ content: '**⏰ انتهى الوقت! لم يضغط أحد على الزر الأخضر.**', components: buildGrid(true, true) }).catch(() => {});
      }
    });
  }
};
