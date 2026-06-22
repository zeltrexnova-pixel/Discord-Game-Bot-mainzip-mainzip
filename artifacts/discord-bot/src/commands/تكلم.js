import { EmbedBuilder, PermissionFlagsBits } from 'discord.js';

export default {
  name: 'تكلم',
  aliases: ['unmute', 'untimeout'],
  cooldown: 3,

  async execute(message, args, client) {
    // ── Permission check ──
    if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
      return message.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xE74C3C)
            .setDescription('**❌ ليس لديك صلاحية استخدام هذا الأمر!**\nتحتاج صلاحية: `Moderate Members`')
        ]
      });
    }

    // ── Determine target ──
    let target = null;

    // Check if it's a reply
    if (message.reference?.messageId) {
      try {
        const replied = await message.channel.messages.fetch(message.reference.messageId);
        target = replied.member || await message.guild.members.fetch(replied.author.id).catch(() => null);
      } catch { /* ignored */ }
    }

    // Check mentions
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
              '**الطرق:**\n' +
              '`-تكلم @شخص` — فك كتم شخص\n' +
              '`-تكلم` (رد على رسالة) — فك كتم صاحب الرسالة'
            )
        ]
      });
    }

    // ── Guards ──
    if (!target.isCommunicationDisabled()) {
      return message.reply({
        embeds: [new EmbedBuilder().setColor(0xE74C3C).setDescription(`**❌ ${target.displayName} ليس مكتوماً!**`)]
      });
    }
    if (!target.moderatable) {
      return message.reply({
        embeds: [new EmbedBuilder().setColor(0xE74C3C).setDescription('**❌ لا أستطيع التعامل مع هذا الشخص!**')]
      });
    }

    try {
      await target.timeout(null, `فك كتم بواسطة ${message.author.tag}`);

      const embed = new EmbedBuilder()
        .setTitle('🔊 تم فك الكتم')
        .setColor(0x2ECC71)
        .setThumbnail(target.user.displayAvatarURL({ size: 128 }))
        .setDescription(
          `**${target.displayName}** يستطيع التكلم الآن!\n\n` +
          `👮 **بواسطة:** ${message.author}`
        );

      await message.reply({ embeds: [embed] });
    } catch (e) {
      console.error('Untimeout error:', e);
      await message.reply({
        embeds: [new EmbedBuilder().setColor(0xE74C3C).setDescription(`**❌ فشل فك الكتم:** ${e.message}`)]
      });
    }
  }
};
