import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits, ChannelType } from 'discord.js';
import { getPrisoner, removePrisoner } from '../utils/database.js';

export default {
  name: 'اعفاء',
  aliases: ['pardon', 'free', 'unjail'],
  cooldown: 3,

  async execute(message, args, client) {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageRoles)) {
      return message.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xE74C3C)
            .setDescription('**❌ ليس لديك صلاحية استخدام هذا الأمر!**\nتحتاج صلاحية: `Manage Roles`')
        ]
      });
    }

    // ── Determine target ──
    let target = null;
    if (message.reference?.messageId) {
      try {
        const replied = await message.channel.messages.fetch(message.reference.messageId);
        target = await message.guild.members.fetch(replied.author.id).catch(() => null);
      } catch { /* ignored */ }
    }
    if (!target && message.mentions.members?.size > 0) {
      target = message.mentions.members.first();
    }

    if (!target) {
      return message.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xE74C3C)
            .setDescription(
              '**❌ لم يتم تحديد أحد!**\n\n' +
              '`اعفاء @شخص` — للإفراج عن شخص\n' +
              '`اعفاء` (رد على رسالة) — للإفراج عن صاحب الرسالة'
            )
        ]
      });
    }

    const prisonerData = getPrisoner(target.id, message.guild.id);
    if (!prisonerData) {
      return message.reply({
        embeds: [new EmbedBuilder().setColor(0xE67E22).setDescription(`**⚠️ ${target.displayName} ليس مسجوناً!**`)]
      });
    }

    // ── Confirmation message ──
    const confirmEmbed = new EmbedBuilder()
      .setColor(0x2ECC71)
      .setTitle('✅ تأكيد الإفراج')
      .setThumbnail(target.user.displayAvatarURL({ size: 128 }))
      .setDescription(
        `هل تريد الإفراج عن **${target.displayName}**؟\n\n` +
        `> سيتم استعادة ${prisonerData.roles.length} رتبة\n` +
        `> سيتم إزالة رتبة **prison**\n` +
        `> سيستعيد وصوله لكل القنوات`
      );

    const confirmRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('pardon_confirm').setLabel('✅ تأكيد').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('pardon_cancel').setLabel('❌ إلغاء').setStyle(ButtonStyle.Secondary),
    );

    const confirmMsg = await message.reply({ embeds: [confirmEmbed], components: [confirmRow] });

    let confirmed = false;
    try {
      const pick = await confirmMsg.awaitMessageComponent({
        filter: i => i.user.id === message.author.id,
        time: 20_000,
      });

      if (pick.customId === 'pardon_cancel') {
        await pick.update({ embeds: [new EmbedBuilder().setColor(0x95A5A6).setDescription('**↩️ تم إلغاء الإفراج.**')], components: [] });
        return;
      }

      confirmed = true;
      await pick.deferUpdate();
    } catch {
      await confirmMsg.edit({ embeds: [new EmbedBuilder().setColor(0x95A5A6).setDescription('**⏰ انتهى وقت التأكيد. تم الإلغاء.**')], components: [] });
      return;
    }

    if (!confirmed) return;

    await confirmMsg.edit({ components: [] });

    // ── Remove all permission overwrites set by the bot ──
    const allChannels = message.guild.channels.cache;
    for (const [, ch] of allChannels) {
      const overwrite = ch.permissionOverwrites?.cache.get(target.id);
      if (overwrite) {
        try { await ch.permissionOverwrites.delete(target.id); } catch { /* skip */ }
      }
    }

    // ── Remove prison role ──
    const prisonRole = message.guild.roles.cache.find(r => r.name.toLowerCase() === 'prison');
    if (prisonRole && target.roles.cache.has(prisonRole.id)) {
      try { await target.roles.remove(prisonRole, 'اعفاء'); } catch (e) {
        console.error('Remove prison role error:', e.message);
      }
    }

    // ── Restore saved roles ──
    let restoredCount = 0;
    for (const roleId of prisonerData.roles) {
      const role = message.guild.roles.cache.get(roleId);
      if (role && !role.managed && role.id !== message.guild.id) {
        try {
          await target.roles.add(role, 'اعفاء — استعادة رتبة');
          restoredCount++;
        } catch { /* skip roles we can't add */ }
      }
    }

    // ── Remove from prisoners database ──
    removePrisoner(target.id, message.guild.id);

    // ── Success embed ──
    const successEmbed = new EmbedBuilder()
      .setTitle('🔓 تم الإفراج')
      .setColor(0x2ECC71)
      .setThumbnail(target.user.displayAvatarURL({ size: 128 }))
      .setDescription(
        `**${target.displayName}** تم الإفراج عنه!\n\n` +
        `✅ **الرتب المستعادة:** ${restoredCount}\n` +
        `🔓 **تم فتح كل القنوات**\n` +
        `👮 **بواسطة:** ${message.author}`
      );

    await confirmMsg.edit({ embeds: [successEmbed] });

    // Notify the freed user
    try {
      await target.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0x2ECC71)
            .setTitle('🔓 تم الإفراج عنك!')
            .setDescription(
              `تم الإفراج عنك من سيرفر **${message.guild.name}**!\n` +
              `بإمكانك التكلم في القنوات مجدداً. 🎉`
            )
        ]
      }).catch(() => {});
    } catch { /* DMs closed */ }
  }
};
