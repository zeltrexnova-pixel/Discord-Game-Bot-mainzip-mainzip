import { makeEmbed, COLORS } from '../utils/embeds.js';
import { ensureUser, getUserRank } from '../utils/database.js';

export default {
  name: 'نقاطي',
  aliases: ['points', 'نقاط', 'balance'],

  async execute(message, args) {
    const target = message.mentions.users.first() || message.author;
    const data = ensureUser(target.id, message.guild.id, target.username);
    const rank = getUserRank(target.id, message.guild.id);
    const winRate = data.games_played > 0 ? ((data.wins / data.games_played) * 100).toFixed(1) : '0.0';

    await message.channel.send({
      embeds: [makeEmbed({
        title: `💰 نقاط ${target.username}`,
        color: COLORS.gold,
        thumbnail: target.displayAvatarURL({ dynamic: true }),
        fields: [
          { name: '💵 النقاط', value: `**${data.points.toLocaleString()}**`, inline: true },
          { name: '🏆 الترتيب', value: `#${rank}`, inline: true },
          { name: '🎮 المباريات', value: `${data.games_played}`, inline: true },
          { name: '✅ انتصارات', value: `${data.wins}`, inline: true },
          { name: '❌ خسائر', value: `${data.losses}`, inline: true },
          { name: '📊 نسبة الفوز', value: `${winRate}%`, inline: true },
        ],
        footer: 'استخدم -تحويل لإرسال نقاط',
      })]
    });
  }
};
