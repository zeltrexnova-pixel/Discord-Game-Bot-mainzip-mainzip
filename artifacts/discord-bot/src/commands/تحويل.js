import { makeEmbed, COLORS } from '../utils/embeds.js';
import { ensureUser, addPoints } from '../utils/database.js';

export default {
  name: 'تحويل',
  aliases: ['transfer', 'send'],

  async execute(message, args) {
    const target = message.mentions.users.first();
    const amount = parseInt(args[1] ?? args[0]);

    if (!target) return message.reply({ embeds: [{ color: 0xFF6B6B, description: '❌ المنشن الشخص اللي تبي تحوّل له.\nمثال: `-تحويل @شخص 500`' }] });
    if (!amount || amount < 1) return message.reply({ embeds: [{ color: 0xFF6B6B, description: '❌ حدد كمية صحيحة.\nمثال: `-تحويل @شخص 500`' }] });
    if (target.id === message.author.id) return message.reply({ embeds: [{ color: 0xFF6B6B, description: '❌ ما تقدر تحوّل لنفسك!' }] });
    if (target.bot) return message.reply({ embeds: [{ color: 0xFF6B6B, description: '❌ ما تقدر تحوّل للبوتات!' }] });

    const sender = ensureUser(message.author.id, message.guild.id, message.author.username);
    if (sender.points < amount) return message.reply({ embeds: [{ color: 0xFF6B6B, description: `❌ رصيدك غير كافٍ! عندك **${sender.points.toLocaleString()}** نقطة فقط.` }] });

    ensureUser(target.id, message.guild.id, target.username);
    addPoints(message.author.id, message.guild.id, -amount, `تحويل لـ ${target.username}`);
    addPoints(target.id, message.guild.id, amount, `تحويل من ${message.author.username}`);

    await message.channel.send({
      embeds: [makeEmbed({
        title: '💸 تم التحويل!',
        color: COLORS.success,
        fields: [
          { name: '📤 من', value: `<@${message.author.id}>`, inline: true },
          { name: '📥 إلى', value: `<@${target.id}>`, inline: true },
          { name: '💰 المبلغ', value: `**${amount.toLocaleString()}** نقطة`, inline: true },
          { name: '💼 رصيدك المتبقي', value: `${(sender.points - amount).toLocaleString()} نقطة`, inline: false },
        ],
        timestamp: true,
      })]
    });
  }
};
