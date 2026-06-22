import {
  joinVoiceChannel,
  VoiceConnectionStatus,
  entersState,
} from '@discordjs/voice';
import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';

function parseChannelId(input) {
  // Accept: channel ID, channel mention <#ID>, or Discord channel link
  const mentionMatch = input.match(/^<#(\d+)>$/);
  if (mentionMatch) return mentionMatch[1];
  const linkMatch = input.match(/channels\/\d+\/(\d+)/);
  if (linkMatch) return linkMatch[1];
  if (/^\d{17,20}$/.test(input.trim())) return input.trim();
  return null;
}

export default {
  name: 'join',
  aliases: ['جوين', 'دخول'],
  cooldown: 5,

  async execute(message, args, client) {
    const guild = message.guild;
    if (!guild) return message.reply('**❌ هذا الأمر يعمل فقط في السيرفرات!**');

    // ─── Step 1: اختر الوضع (Voice أو Deaf) ─────────────────────────────
    const modeEmbed = new EmbedBuilder()
      .setTitle('🎤 إعداد الفويس')
      .setColor(0x6C5CE7)
      .setDescription(
        '**اختر وضع البوت في الفويس:**\n\n' +
        '🔊 **صوتي** — البوت يسمع ويتكلم\n' +
        '🔇 **صامت** — البوت يدخل بدون صوت (deafen)'
      )
      .setFooter({ text: 'لديك 30 ثانية للاختيار' });

    const modeRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('join_voice')
        .setLabel('🔊 صوتي')
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId('join_deaf')
        .setLabel('🔇 صامت (Deafen)')
        .setStyle(ButtonStyle.Secondary),
    );

    const modeMsg = await message.channel.send({ embeds: [modeEmbed], components: [modeRow] });

    let selfDeaf = false;
    try {
      const modeInteraction = await modeMsg.awaitMessageComponent({
        filter: i => i.user.id === message.author.id,
        time: 30_000,
      });
      selfDeaf = modeInteraction.customId === 'join_deaf';
      await modeInteraction.deferUpdate();
    } catch {
      await modeMsg.edit({ embeds: [new EmbedBuilder().setColor(0xFF6B6B).setDescription('❌ انتهى الوقت! أعد المحاولة.')], components: [] });
      return;
    }

    await modeMsg.edit({ components: [] });

    // ─── Step 2: اطلب رابط أو ID الفويس ─────────────────────────────────
    const askEmbed = new EmbedBuilder()
      .setColor(0x6C5CE7)
      .setDescription(
        '📎 **أرسل رابط القناة الصوتية أو ID الفويس**\n\n' +
        '**مثال:**\n' +
        '`https://discord.com/channels/123.../456...`\n' +
        '`<#قناةID>`\n' +
        '`1234567890123456789`'
      )
      .setFooter({ text: 'لديك 60 ثانية للإرسال' });

    await message.channel.send({ embeds: [askEmbed] });

    let channelId;
    try {
      const collected = await message.channel.awaitMessages({
        filter: m => m.author.id === message.author.id,
        max: 1,
        time: 60_000,
        errors: ['time'],
      });
      const input = collected.first().content.trim();
      channelId = parseChannelId(input);

      if (!channelId) {
        return message.channel.send({
          embeds: [new EmbedBuilder().setColor(0xFF6B6B).setDescription('❌ رابط أو ID غير صحيح! جرب مرة ثانية.')],
        });
      }
    } catch {
      return message.channel.send({
        embeds: [new EmbedBuilder().setColor(0xFF6B6B).setDescription('❌ انتهى الوقت! أعد المحاولة.')],
      });
    }

    // ─── Step 3: ابحث عن القناة وادخلها ─────────────────────────────────
    let voiceChannel;
    try {
      voiceChannel = await guild.channels.fetch(channelId);
    } catch {
      return message.channel.send({
        embeds: [new EmbedBuilder().setColor(0xFF6B6B).setDescription('❌ ما قدرت أجد القناة! تأكد أن الـ ID أو الرابط صحيح.')],
      });
    }

    if (!voiceChannel || !voiceChannel.isVoiceBased()) {
      return message.channel.send({
        embeds: [new EmbedBuilder().setColor(0xFF6B6B).setDescription('❌ هذه ليست قناة صوتية!')],
      });
    }

    const permissions = voiceChannel.permissionsFor(guild.members.me);
    if (!permissions?.has('Connect') || !permissions?.has('Speak')) {
      return message.channel.send({
        embeds: [new EmbedBuilder().setColor(0xFF6B6B).setDescription('❌ ليس لدي صلاحية الدخول لهذه القناة!')],
      });
    }

    try {
      const connection = joinVoiceChannel({
        channelId: voiceChannel.id,
        guildId: guild.id,
        adapterCreator: guild.voiceAdapterCreator,
        selfDeaf,
        selfMute: false,
      });

      await entersState(connection, VoiceConnectionStatus.Ready, 10_000);

      const modeLabel = selfDeaf ? '🔇 صامت (Deafen)' : '🔊 صوتي';
      const successEmbed = new EmbedBuilder()
        .setTitle('✅ دخلت الفويس!')
        .setColor(0x00D2D3)
        .setDescription(
          `**القناة:** ${voiceChannel.name}\n` +
          `**الوضع:** ${modeLabel}\n\n` +
          `استخدم \`-leave\` لإخراج البوت من الفويس.`
        )
        .setFooter({ text: `طلب بواسطة ${message.author.username}` });

      await message.channel.send({ embeds: [successEmbed] });

      // الحفاظ على الاتصال عند الانقطاع
      connection.on(VoiceConnectionStatus.Disconnected, async () => {
        try {
          await Promise.race([
            entersState(connection, VoiceConnectionStatus.Signalling, 5_000),
            entersState(connection, VoiceConnectionStatus.Connecting, 5_000),
          ]);
        } catch {
          connection.destroy();
        }
      });

    } catch (err) {
      console.error('[join] Voice error:', err);
      return message.channel.send({
        embeds: [new EmbedBuilder().setColor(0xFF6B6B).setDescription(`❌ فشل الدخول: \`${err.message}\``)],
      });
    }
  },
};
