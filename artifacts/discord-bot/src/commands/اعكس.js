import { EmbedBuilder } from 'discord.js';
import { ensureUser, recordGameResult } from '../utils/database.js';

const activeChannels = new Set();

const WORDS = [
  'مرحبا','ديسكورد','العاب','سريع','روليت','مافيا','فيديو','كلمة','شجاعة','اسد',
  'قمر','نجمة','سماء','بحر','جبل','صحراء','كتاب','قلم','باب','نافذة',
  'شمس','نار','سلام','فرح','ضحكة','بطل','قوة','حلم','قلب','روح',
  'طريق','دولة','ارض','سحاب','مطر','ثلج','نهر','غابة','ذهب','خشب',
  'خبز','سمك','تفاح','حليب','عسل','نمر','فيل','صقر','نسر','كلب',
  'حصان','جمل','بطة','ديك','قطة','نار','حجر','ماء','هواء','تراب',
  'شاطئ','نهضة','قيادة','ابداع','حضارة','تراث','ثقافة','جزيرة','بركان',
];

function reverseArabic(str) {
  return str.split('').reverse().join('');
}

export default {
  name: 'اعكس',
  aliases: ['reverse', 'عكس'],
  cooldown: 5,

  async execute(message, args, client) {
    const channelId = message.channel.id;
    if (activeChannels.has(channelId)) return message.reply('**❌ يوجد لعبة نشطة!**');
    activeChannels.add(channelId);

    const word     = WORDS[Math.floor(Math.random() * WORDS.length)];
    const reversed = reverseArabic(word);

    const embed = new EmbedBuilder()
      .setTitle('🔄 اعكس الكلمة!')
      .setColor(0x3498DB)
      .setDescription(
        `## \`${reversed}\`\n\n` +
        '**اعكس هذه الكلمة واكتبها صحيحة!**\n' +
        '⏱ لديك **20 ثانية**'
      )
      .setFooter({ text: 'أسرع لاعب يكتب الجواب يفوز!' });

    await message.channel.send({ embeds: [embed] });

    try {
      const collected = await message.channel.awaitMessages({
        filter: m => !m.author.bot && m.content.trim() === word,
        max: 1, time: 20_000, errors: ['time'],
      });
      const winner = collected.first().author;
      ensureUser(winner.id, message.guild.id, winner.username);
      recordGameResult(winner.id, message.guild.id, 'اعكس', 'win', 1);

      const winEmbed = new EmbedBuilder()
        .setTitle('🎉 صحيح!')
        .setColor(0x2ECC71)
        .setDescription(
          `**<@${winner.id}> فاز!**\n` +
          `✅ الجواب: **${word}**\n` +
          `💰 **+1 نقطة**`
        );
      await message.channel.send({ embeds: [winEmbed] });
    } catch {
      const loseEmbed = new EmbedBuilder()
        .setTitle('⏰ انتهى الوقت!')
        .setColor(0xE74C3C)
        .setDescription(`الكلمة الصحيحة كانت: **${word}**`);
      await message.channel.send({ embeds: [loseEmbed] });
    }

    activeChannels.delete(channelId);
  }
};
