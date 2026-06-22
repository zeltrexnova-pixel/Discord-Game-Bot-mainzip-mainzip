import { makeEmbed, COLORS } from '../utils/embeds.js';
import { ensureUser, addPoints } from '../utils/database.js';

export default {
  name: 'add',
  aliases: ['addpoints', 'اضف'],

  async execute(message, args) {
    if (!message.member.permissions.has('Administrator') && !message.member.permissions.has('ManageGuild')) {
      return message.reply({ embeds: [{ color: 0xFF6B6B, description: '❌ هذا الأمر للمشرفين فقط!' }] });
    }

    const target = message.mentions.users.first();
    const amount = parseInt(args[1] ?? args[0]);

    if (!target) return message.reply({ embeds: [{ color: 0xFF6B6B, description: '❌ مثال: `-add @شخص 500`' }] });
    if (!amount) return message.reply({ embeds: [{ color: 0xFF6B6B, description: '❌ مثال: `-add @شخص 500`' }] });

    ensureUser(target.id, message.guild.id, target.username);
    const updated = addPoints(target.id, message.guild.id, amount, `إضافة من مشرف`);

    await message.channel.send({
      embeds: [makeEmbed({
        title: '✅ تمت الإضافة',
        color: COLORS.success,
        fields: [
          { name: '👤 اللاعب', value: `<@${target.id}>`, inline: true },
          { name: '💰 المضاف', value: `${amount > 0 ? '+' : ''}${amount.toLocaleString()}`, inline: true },
          { name: '💼 الرصيد الكلي', value: `${updated.points.toLocaleString()}`, inline: true },
        ],
      })]
    });
  }
};
