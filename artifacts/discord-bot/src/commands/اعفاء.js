import { PermissionFlagsBits } from 'discord.js';
import { getPrisoner, removePrisoner } from '../utils/database.js';

export default {
  name: 'اعفاء',
  aliases: ['pardon', 'free', 'unjail'],
  cooldown: 3,

  async execute(message, args, client) {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageRoles)) return;

    let target = null;
    if (message.reference?.messageId) {
      try {
        const replied = await message.channel.messages.fetch(message.reference.messageId);
        target = await message.guild.members.fetch(replied.author.id).catch(() => null);
      } catch { /* ignored */ }
    }
    if (!target && message.mentions.members?.size > 0) target = message.mentions.members.first();

    if (!target) return;

    const prisonerData = getPrisoner(target.id, message.guild.id);
    if (!prisonerData) return;

    // Remove all user permission overwrites
    for (const [, ch] of message.guild.channels.cache) {
      const overwrite = ch.permissionOverwrites?.cache.get(target.id);
      if (overwrite) {
        try { await ch.permissionOverwrites.delete(target.id); } catch { /* skip */ }
      }
    }

    // Remove prison role
    const prisonRole = message.guild.roles.cache.find(r => r.name.toLowerCase() === 'prison');
    if (prisonRole && target.roles.cache.has(prisonRole.id)) {
      try { await target.roles.remove(prisonRole, 'اعفاء'); } catch { /* ignore */ }
    }

    // Restore saved roles
    for (const roleId of prisonerData.roles) {
      const role = message.guild.roles.cache.get(roleId);
      if (role && !role.managed && role.id !== message.guild.id) {
        try { await target.roles.add(role, 'اعفاء — استعادة رتبة'); } catch { /* skip */ }
      }
    }

    removePrisoner(target.id, message.guild.id);

    // Notify freed user via DM
    try {
      await target.send(`🔓 تم الإفراج عنك من سيرفر **${message.guild.name}**! 🎉`).catch(() => {});
    } catch { /* DMs closed */ }

    await message.react('✅').catch(() => {});
  }
};
