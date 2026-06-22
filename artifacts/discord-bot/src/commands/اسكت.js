import { EmbedBuilder, PermissionFlagsBits } from 'discord.js';

export default {
  name: 'اسكت',
  aliases: ['mute', 'timeout'],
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

    // ── Determine target and duration ──
    let target = null;
    let durationMinutes = 10; // default 10 minutes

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

    // Parse duration from args
    for (const arg of args) {
      const num = parseInt(arg);
      if (!isNaN(num) && num > 0) {
        durationMinutes = Math.min(num, 40320); // max 28 days
        break;
      }
    }

    if (!target) {
      return message.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xE74C3C)
            .setDescription(
              '**❌ لم يتم تحديد أحد!**\n\n' +
              '**الطرق:**\n' +
              '`-اسكت @شخص` — كتم لمدة 10 دقائق\n' +
              '`-اسكت @شخص 30` — كتم لمدة 30 دقيقة\n' +
              '`-اسكت` (رد على رسالة) — كتم صاحب الرسالة'
            )
        ]
      });
    }

    // ── Guards ──
    if (target.id === message.author.id) {
      return message.reply({ embeds: [new EmbedBuilder().setColor(0xE74C3C).setDescription('**❌ لا تستطيع كتم نفسك!**')] });
    }
    if (target.id === client.user.id) {
      return message.reply({ embeds: [new EmbedBuilder().setColor(0xE74C3C).setDescription('**❌ لا تستطيع كتم البوت!**')] });
    }
    if (!target.moderatable) {
      return message.reply({
        embeds: [new EmbedBuilder().setColor(0xE74C3C).setDescription('**❌ لا أستطيع كتم هذا الشخص! (أدمن أو أعلى رتبة مني)**')]
      });
    }

    const durationMs = durationMinutes * 60 * 1000;
    const until = new Date(Date.now() + durationMs);

    try {
      await target.timeout(durationMs, `كتم بواسطة ${message.author.tag}`);

      const embed = new EmbedBuilder()
        .setTitle('🔇 تم الكتم')
        .setColor(0xE67E22)
        .setThumbnail(target.user.displayAvatarURL({ size: 128 }))
        .setDescription(
          `**${target.displayName}** تم كتمه!\n\n` +
          `⏱ **المدة:** ${formatDuration(durationMinutes)}\n` +
          `🕐 **ينتهي:** <t:${Math.floor(until.getTime() / 1000)}:R>\n` +
          `👮 **بواسطة:** ${message.author}`
        )
        .setFooter({ text: `استخدم -تكلم لفك الكتم` });

      await message.reply({ embeds: [embed] });
    } catch (e) {
      console.error('Timeout error:', e);
      await message.reply({
        embeds: [new EmbedBuilder().setColor(0xE74C3C).setDescription(`**❌ فشل الكتم:** ${e.message}`)]
      });
    }
  }
};

function formatDuration(minutes) {
  if (minutes < 60) return `${minutes} دقيقة`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (m === 0) return `${h} ساعة`;
  return `${h} ساعة و${m} دقيقة`;
}
