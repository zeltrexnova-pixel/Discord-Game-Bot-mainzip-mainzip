import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits, ChannelType, OverwriteType } from 'discord.js';
import { savePrisoner, getPrisoner } from '../utils/database.js';

export default {
  name: 'سجن',
  aliases: ['jail', 'prison'],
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
              '`سجن @شخص` — لسجن شخص\n' +
              '`سجن` (رد على رسالة) — لسجن صاحب الرسالة'
            )
        ]
      });
    }

    if (target.id === message.author.id)
      return message.reply({ embeds: [new EmbedBuilder().setColor(0xE74C3C).setDescription('**❌ لا تستطيع سجن نفسك!**')] });
    if (target.id === client.user.id)
      return message.reply({ embeds: [new EmbedBuilder().setColor(0xE74C3C).setDescription('**❌ لا تستطيع سجن البوت!**')] });
    if (!target.manageable)
      return message.reply({ embeds: [new EmbedBuilder().setColor(0xE74C3C).setDescription('**❌ لا أستطيع إدارة هذا الشخص! (أدمن أو رتبة أعلى مني)**')] });

    if (getPrisoner(target.id, message.guild.id)) {
      return message.reply({ embeds: [new EmbedBuilder().setColor(0xE67E22).setDescription(`**⚠️ ${target.displayName} مسجون بالفعل!**`)] });
    }

    // ── Find prison role ──
    const prisonRole = message.guild.roles.cache.find(r => r.name.toLowerCase() === 'prison');
    if (!prisonRole) {
      return message.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xE74C3C)
            .setDescription('**❌ لم أجد رتبة اسمها `prison` في السيرفر!**\nأنشئ رتبة باسم `prison` أولاً.')
        ]
      });
    }

    // ── Find prison channel ──
    const prisonChannel = message.guild.channels.cache.find(
      c => c.name.toLowerCase() === 'prison' && c.type === ChannelType.GuildText
    );

    // ── Confirmation message ──
    const confirmEmbed = new EmbedBuilder()
      .setColor(0xE67E22)
      .setTitle('⚠️ تأكيد السجن')
      .setThumbnail(target.user.displayAvatarURL({ size: 128 }))
      .setDescription(
        `هل تريد سجن **${target.displayName}**؟\n\n` +
        `> سيتم حفظ رتبه الحالية وإزالتها\n` +
        `> سيُعطى رتبة **prison**\n` +
        (prisonChannel ? `> سيرى فقط قناة <#${prisonChannel.id}>` : '> ⚠️ لم تُوجد قناة prison — سيُطبق عبر الرتبة فقط') +
        `\n\n**للتراجع: اضغط إلغاء**`
      );

    const confirmRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('jail_confirm').setLabel('✅ تأكيد').setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId('jail_cancel').setLabel('❌ إلغاء').setStyle(ButtonStyle.Secondary),
    );

    const confirmMsg = await message.reply({ embeds: [confirmEmbed], components: [confirmRow] });

    let confirmed = false;
    try {
      const pick = await confirmMsg.awaitMessageComponent({
        filter: i => i.user.id === message.author.id,
        time: 20_000,
      });

      if (pick.customId === 'jail_cancel') {
        await pick.update({ embeds: [new EmbedBuilder().setColor(0x95A5A6).setDescription('**↩️ تم إلغاء السجن.**')], components: [] });
        return;
      }

      confirmed = true;
      await pick.deferUpdate();
    } catch {
      await confirmMsg.edit({ embeds: [new EmbedBuilder().setColor(0x95A5A6).setDescription('**⏰ انتهى وقت التأكيد. تم الإلغاء.**')], components: [] });
      return;
    }

    if (!confirmed) return;

    // ── Execute jail ──
    await confirmMsg.edit({ components: [] });

    // Save current roles (exclude @everyone and managed roles)
    const savedRoleIds = target.roles.cache
      .filter(r => r.id !== message.guild.id && !r.managed)
      .map(r => r.id);

    savePrisoner(target.id, message.guild.id, savedRoleIds);

    // Remove all non-managed roles
    try {
      const rolesToRemove = target.roles.cache
        .filter(r => r.id !== message.guild.id && !r.managed);
      await target.roles.remove([...rolesToRemove.keys()], 'سجن');
    } catch (e) {
      console.error('Role remove error:', e.message);
    }

    // Add prison role
    try { await target.roles.add(prisonRole, 'سجن'); } catch (e) {
      console.error('Prison role add error:', e.message);
    }

    // Restrict channel access
    let channelsRestricted = 0;
    const allChannels = message.guild.channels.cache;

    for (const [, ch] of allChannels) {
      if (ch.type !== ChannelType.GuildText && ch.type !== ChannelType.GuildCategory) continue;
      if (prisonChannel && ch.id === prisonChannel.id) continue;

      try {
        await ch.permissionOverwrites.edit(target.id, { ViewChannel: false });
        channelsRestricted++;
      } catch { /* skip channels we can't edit */ }
    }

    // Explicitly allow prison channel
    if (prisonChannel) {
      try {
        await prisonChannel.permissionOverwrites.edit(target.id, {
          ViewChannel: true,
          SendMessages: true,
          ReadMessageHistory: true,
        });
      } catch { /* ignored */ }
    }

    // ── Success embed ──
    const successEmbed = new EmbedBuilder()
      .setTitle('🔒 تم السجن')
      .setColor(0xE74C3C)
      .setThumbnail(target.user.displayAvatarURL({ size: 128 }))
      .setDescription(
        `**${target.displayName}** تم سجنه!\n\n` +
        `💾 **الرتب المحفوظة:** ${savedRoleIds.length}\n` +
        `🔒 **القنوات المقيّدة:** ${channelsRestricted}\n` +
        (prisonChannel ? `🏛️ **قناة السجن:** <#${prisonChannel.id}>\n` : '') +
        `👮 **بواسطة:** ${message.author}\n\n` +
        `*للإفراج: \`اعفاء @${target.displayName}\`*`
      );

    await confirmMsg.edit({ embeds: [successEmbed] });

    // Notify in prison channel
    if (prisonChannel) {
      await prisonChannel.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0xE74C3C)
            .setDescription(
              `🔒 <@${target.id}> مرحباً بك في السجن.\n` +
              `*انتظر حتى يصدر بحقك حكم الإفراج.*`
            )
        ]
      }).catch(() => {});
    }
  }
};
