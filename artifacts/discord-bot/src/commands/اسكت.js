import { EmbedBuilder, PermissionFlagsBits } from 'discord.js';

export default {
  name: 'اسكت',
  aliases: ['mute', 'timeout'],
  cooldown: 3,

  async execute(message, args, client) {
    if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) return;

    let target = null;
    let durationMinutes = 10;

    if (message.reference?.messageId) {
      try {
        const replied = await message.channel.messages.fetch(message.reference.messageId);
        target = replied.member || await message.guild.members.fetch(replied.author.id).catch(() => null);
      } catch { /* ignored */ }
    }
    if (!target && message.mentions.members?.size > 0) target = message.mentions.members.first();

    for (const arg of args) {
      const num = parseInt(arg);
      if (!isNaN(num) && num > 0) { durationMinutes = Math.min(num, 40320); break; }
    }

    if (!target || target.id === message.author.id || target.id === client.user.id || !target.moderatable) return;

    try {
      await target.timeout(durationMinutes * 60 * 1000, `كتم بواسطة ${message.author.tag}`);
      await message.react('✅').catch(() => {});
    } catch { /* ignore */ }
  }
};
