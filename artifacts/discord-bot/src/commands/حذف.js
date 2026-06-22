import { EmbedBuilder, PermissionFlagsBits } from 'discord.js';

export default {
  name: 'حذف',
  aliases: ['clear', 'purge', 'delete'],
  cooldown: 3,

  async execute(message, args, client) {
    // ── Permission check ──
    if (!message.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
      return message.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xE74C3C)
            .setDescription('**❌ ليس لديك صلاحية استخدام هذا الأمر!**\nتحتاج صلاحية: `Manage Messages`')
        ]
      });
    }

    const isReply    = !!message.reference?.messageId;
    const hasMention = message.mentions.users.size > 0;
    const numArg     = args.find(a => !isNaN(parseInt(a)) && !a.startsWith('<'));
    const count      = numArg ? Math.min(Math.max(1, parseInt(numArg)), 100) : 1;

    // ─── CASE 1: رد على رسالة → حذف الرسالتين ───────────────────────────────
    if (isReply && !hasMention) {
      try {
        const replied = await message.channel.messages.fetch(message.reference.messageId);
        const toDelete = [message.id, replied.id];
        await message.channel.bulkDelete(toDelete, true).catch(async () => {
          for (const id of toDelete) {
            await message.channel.messages.fetch(id).then(m => m.delete()).catch(() => {});
          }
        });
        const confirm = await message.channel.send({
          embeds: [new EmbedBuilder().setColor(0xE74C3C).setDescription('**🗑️ تم حذف الرسالتين.**')]
        });
        setTimeout(() => confirm.delete().catch(() => {}), 3000);
      } catch (e) {
        console.error('Delete reply error:', e);
        return message.reply({ embeds: [new EmbedBuilder().setColor(0xE74C3C).setDescription('**❌ فشل الحذف!**')] });
      }
      return;
    }

    // ─── CASE 2: منشن شخص → حذف رسائله ──────────────────────────────────────
    if (hasMention) {
      const targetUser = message.mentions.users.first();
      const deleteCount = count > 1 ? count : 20; // default to 20 if no number given

      try {
        await message.delete().catch(() => {});
        const fetched = await message.channel.messages.fetch({ limit: 100 });
        const userMsgs = fetched
          .filter(m => m.author.id === targetUser.id)
          .first(deleteCount);

        if (userMsgs.length === 0) {
          const noMsg = await message.channel.send({
            embeds: [new EmbedBuilder().setColor(0xE67E22).setDescription(`**⚠️ لا توجد رسائل لـ <@${targetUser.id}> في آخر 100 رسالة.**`)]
          });
          setTimeout(() => noMsg.delete().catch(() => {}), 4000);
          return;
        }

        const ids = userMsgs.map(m => m.id);
        await message.channel.bulkDelete(ids, true).catch(async () => {
          for (const id of ids) {
            await message.channel.messages.fetch(id).then(m => m.delete()).catch(() => {});
          }
        });

        const confirm = await message.channel.send({
          embeds: [
            new EmbedBuilder()
              .setColor(0xE74C3C)
              .setDescription(`**🗑️ تم حذف ${userMsgs.length} رسالة لـ <@${targetUser.id}>.**`)
          ]
        });
        setTimeout(() => confirm.delete().catch(() => {}), 4000);
      } catch (e) {
        console.error('Delete user msgs error:', e);
        return message.channel.send({ embeds: [new EmbedBuilder().setColor(0xE74C3C).setDescription('**❌ فشل الحذف!**')] });
      }
      return;
    }

    // ─── CASE 3: رقم أو بدون → حذف N رسالة ──────────────────────────────────
    const deleteCount = count + 1; // +1 to include the command message itself
    try {
      const fetched = await message.channel.messages.fetch({ limit: Math.min(deleteCount, 100) });
      const toDelete = fetched.first(deleteCount);
      const ids = toDelete.map(m => m.id);

      await message.channel.bulkDelete(ids, true).catch(async () => {
        for (const id of ids) {
          await message.channel.messages.fetch(id).then(m => m.delete()).catch(() => {});
        }
      });

      const actualDeleted = Math.min(count, toDelete.length - 1);
      const confirm = await message.channel.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0xE74C3C)
            .setDescription(`**🗑️ تم حذف ${actualDeleted} رسالة.**`)
        ]
      });
      setTimeout(() => confirm.delete().catch(() => {}), 3000);
    } catch (e) {
      console.error('Bulk delete error:', e);
      return message.channel.send({ embeds: [new EmbedBuilder().setColor(0xE74C3C).setDescription('**❌ فشل الحذف! (الرسائل أقدم من 14 يوم لا يمكن حذفها)**')] });
    }
  }
};
