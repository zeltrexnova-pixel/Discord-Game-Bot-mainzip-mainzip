import { PermissionFlagsBits, ChannelType } from 'discord.js';
import { savePrisoner, getPrisoner } from '../utils/database.js';

export default {
  name: 'سجن',
  aliases: ['jail', 'prison'],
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

    if (!target || target.id === message.author.id || target.id === client.user.id || !target.manageable) return;
    if (getPrisoner(target.id, message.guild.id)) return;

    const prisonRole = message.guild.roles.cache.find(r => r.name.toLowerCase() === 'prison');
    if (!prisonRole) return;

    const prisonChannel = message.guild.channels.cache.find(
      c => c.name.toLowerCase() === 'prison' && c.type === ChannelType.GuildText
    );

    // Save roles
    const savedRoleIds = target.roles.cache
      .filter(r => r.id !== message.guild.id && !r.managed)
      .map(r => r.id);

    savePrisoner(target.id, message.guild.id, savedRoleIds);

    // Remove all non-managed roles
    try {
      const rolesToRemove = target.roles.cache.filter(r => r.id !== message.guild.id && !r.managed);
      await target.roles.remove([...rolesToRemove.keys()], 'سجن');
    } catch { /* ignore */ }

    // Add prison role
    try { await target.roles.add(prisonRole, 'سجن'); } catch { /* ignore */ }

    // Restrict channels
    for (const [, ch] of message.guild.channels.cache) {
      if (ch.type !== ChannelType.GuildText && ch.type !== ChannelType.GuildCategory) continue;
      if (prisonChannel && ch.id === prisonChannel.id) continue;
      try { await ch.permissionOverwrites.edit(target.id, { ViewChannel: false }); } catch { /* skip */ }
    }

    // Allow prison channel
    if (prisonChannel) {
      try {
        await prisonChannel.permissionOverwrites.edit(target.id, {
          ViewChannel: true, SendMessages: true, ReadMessageHistory: true,
        });
        await prisonChannel.send(`🔒 <@${target.id}> مرحباً بك في السجن.`).catch(() => {});
      } catch { /* ignore */ }
    }

    await message.react('✅').catch(() => {});
  }
};
