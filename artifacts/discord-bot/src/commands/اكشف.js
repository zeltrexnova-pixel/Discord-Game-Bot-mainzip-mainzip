import { ensureUser, recordGameResult } from '../utils/database.js';

const activeChannels = new Set();

const WORDS = [
  'شجاعة','مدرسة','سيارة','طائرة','مستشفى','حديقة','مكتبة','مطبخ','غرفة','شاشة',
  'هاتف','ساعة','كرسي','طاولة','نافذة','سلم','باحة','مسبح','ملعب','مطعم',
  'فندق','سوق','صيدلية','بنك','متحف','قلعة','مسجد','مطار','ميناء','قطار',
  'دراجة','سفينة','منارة','برج','جزيرة','بركان','صخرة','مغارة','واحة','تلة',
];

function maskWord(word, revealed) {
  return word.split('').map((ch, i) => revealed.has(i) ? ch : '\\_').join(' ');
}

export default {
  name: 'اكشف',
  aliases: ['reveal', 'اكتشف'],
  cooldown: 5,

  async execute(message, args, client) {
    const channelId = message.channel.id;
    if (activeChannels.has(channelId)) return message.reply('**❌ يوجد لعبة نشطة!**');
    activeChannels.add(channelId);

    const word = WORDS[Math.floor(Math.random() * WORDS.length)];
    const revealed = new Set([0, word.length - 1]);
    let done = false;

    let gameMsg = await message.channel.send(
      `**🔍 اكشف الكلمة — ${word.length} حروف • 30 ثانية**\n\`${maskWord(word, revealed)}\``
    );

    const revealTimer = setInterval(async () => {
      if (done) return clearInterval(revealTimer);
      const unrevealed = Array.from({ length: word.length }, (_, i) => i).filter(i => !revealed.has(i));
      if (unrevealed.length === 0) return clearInterval(revealTimer);
      revealed.add(unrevealed[Math.floor(Math.random() * unrevealed.length)]);
      await gameMsg.edit(
        `**🔍 اكشف الكلمة — ${word.length} حروف**\n\`${maskWord(word, revealed)}\``
      ).catch(() => {});
    }, 5000);

    try {
      const collected = await message.channel.awaitMessages({
        filter: m => !m.author.bot && m.content.trim() === word,
        max: 1, time: 30_000, errors: ['time'],
      });
      done = true;
      clearInterval(revealTimer);
      const winner = collected.first().author;
      ensureUser(winner.id, message.guild.id, winner.username);
      recordGameResult(winner.id, message.guild.id, 'اكشف', 'win', 1);
      await gameMsg.edit(`**🔍 اكشف الكلمة — ${word} ✅**`).catch(() => {});
      await message.channel.send(`**🎉 <@${winner.id}> فاز!\n✅ الجواب: ${word}\n+1 نقطة**`);
    } catch {
      done = true;
      clearInterval(revealTimer);
      await message.channel.send(`**⏰ انتهى الوقت! الكلمة كانت: ${word}**`);
    }

    activeChannels.delete(channelId);
  }
};
