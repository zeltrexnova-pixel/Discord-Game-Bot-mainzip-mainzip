import { PermissionFlagsBits } from 'discord.js';

export default {
  name: 'تكلم',
  aliases: ['unmute', 'untimeout'],
  cooldown: 3,

  async execute(message, args, client) {
    if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) return;

    let target = null;

    if (message.reference?.messageId) {
      try {
        const replied = await message.channel.messages.fetch(message.reference.messageId);
        target = replied.member || await message.guild.members.fetch(replied.author.id).catch(() => null);
      } catch { /* ignored */ }
    }
    if (!target && message.mentions.members?.size > 0) target = message.mentions.members.first();

    if (!target || !target.isCommunicationDisabled() || !target.moderatable) return;

    try {
      await target.timeout(null, `فك كتم بواسطة ${message.author.tag}`);
      await message.react('✅').catch(() => {});
    } catch { /* ignore */ }
  }
};
