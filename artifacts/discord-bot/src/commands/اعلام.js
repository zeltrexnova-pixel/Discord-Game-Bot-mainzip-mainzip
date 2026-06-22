import { AttachmentBuilder } from 'discord.js';
import { ensureUser, recordGameResult } from '../utils/database.js';
import { generateFlagChallengeImage } from '../utils/imageGen.js';

const activeChannels = new Set();

const FLAGS = [
  { code: 'sa', name: 'السعودية', aliases: ['المملكة','سعوديه','السعوديه'] },
  { code: 'ae', name: 'الإمارات', aliases: ['الامارات','إمارات','امارات'] },
  { code: 'kw', name: 'الكويت', aliases: ['كويت'] },
  { code: 'qa', name: 'قطر', aliases: [] },
  { code: 'bh', name: 'البحرين', aliases: ['بحرين'] },
  { code: 'om', name: 'عُمان', aliases: ['عمان','سلطنة عمان'] },
  { code: 'ye', name: 'اليمن', aliases: ['يمن'] },
  { code: 'iq', name: 'العراق', aliases: ['عراق'] },
  { code: 'sy', name: 'سوريا', aliases: ['سوريه','الشام'] },
  { code: 'lb', name: 'لبنان', aliases: [] },
  { code: 'jo', name: 'الأردن', aliases: ['الاردن','اردن'] },
  { code: 'ps', name: 'فلسطين', aliases: [] },
  { code: 'eg', name: 'مصر', aliases: [] },
  { code: 'ly', name: 'ليبيا', aliases: [] },
  { code: 'tn', name: 'تونس', aliases: [] },
  { code: 'dz', name: 'الجزائر', aliases: ['جزائر'] },
  { code: 'ma', name: 'المغرب', aliases: ['مغرب'] },
  { code: 'sd', name: 'السودان', aliases: ['سودان'] },
  { code: 'so', name: 'الصومال', aliases: ['صومال'] },
  { code: 'mr', name: 'موريتانيا', aliases: [] },
  { code: 'us', name: 'أمريكا', aliases: ['امريكا','الولايات المتحدة','usa'] },
  { code: 'gb', name: 'بريطانيا', aliases: ['انجلترا','المملكة المتحدة','uk'] },
  { code: 'fr', name: 'فرنسا', aliases: [] },
  { code: 'de', name: 'ألمانيا', aliases: ['المانيا','جرمانيا'] },
  { code: 'it', name: 'إيطاليا', aliases: ['ايطاليا'] },
  { code: 'es', name: 'إسبانيا', aliases: ['اسبانيا'] },
  { code: 'ru', name: 'روسيا', aliases: [] },
  { code: 'cn', name: 'الصين', aliases: ['صين'] },
  { code: 'jp', name: 'اليابان', aliases: ['يابان'] },
  { code: 'kr', name: 'كوريا الجنوبية', aliases: ['كوريا','كوريا الجنوبيه'] },
  { code: 'in', name: 'الهند', aliases: ['هند'] },
  { code: 'pk', name: 'باكستان', aliases: [] },
  { code: 'tr', name: 'تركيا', aliases: ['تركيه'] },
  { code: 'ir', name: 'إيران', aliases: ['ايران'] },
  { code: 'br', name: 'البرازيل', aliases: ['برازيل'] },
  { code: 'mx', name: 'المكسيك', aliases: ['مكسيك'] },
  { code: 'ca', name: 'كندا', aliases: [] },
  { code: 'au', name: 'أستراليا', aliases: ['استراليا'] },
  { code: 'za', name: 'جنوب أفريقيا', aliases: ['جنوب افريقيا'] },
  { code: 'ng', name: 'نيجيريا', aliases: [] },
  { code: 'th', name: 'تايلاند', aliases: ['تايلند'] },
  { code: 'id', name: 'إندونيسيا', aliases: ['اندونيسيا'] },
  { code: 'my', name: 'ماليزيا', aliases: [] },
  { code: 'nl', name: 'هولندا', aliases: [] },
  { code: 'pl', name: 'بولندا', aliases: [] },
  { code: 'ar', name: 'الأرجنتين', aliases: ['ارجنتين'] },
  { code: 'pt', name: 'البرتغال', aliases: ['برتغال'] },
  { code: 'ch', name: 'سويسرا', aliases: [] },
  { code: 'se', name: 'السويد', aliases: ['سويد'] },
  { code: 'no', name: 'النرويج', aliases: ['نرويج'] },
];

export default {
  name: 'اعلام',
  aliases: ['flags', 'علم', 'flag'],
  cooldown: 5,

  async execute(message, args, client) {
    const channelId = message.channel.id;
    if (activeChannels.has(channelId)) return message.reply('**❌ يوجد لعبة نشطة!**');
    activeChannels.add(channelId);

    const flag = FLAGS[Math.floor(Math.random() * FLAGS.length)];
    const allAnswers = [flag.name.toLowerCase(), ...flag.aliases.map(a => a.toLowerCase())];

    let imgBuffer = null;
    try {
      imgBuffer = await generateFlagChallengeImage(flag.code);
    } catch (e) {
      console.error('Flag image failed:', e.message);
    }

    if (imgBuffer) {
      const attachment = new AttachmentBuilder(imgBuffer, { name: 'flag_challenge.png' });
      await message.channel.send({
        content: '**🏳️ اعلام — ما اسم هذا العلم؟ لديك 20 ثانية!**',
        files: [attachment],
      });
    } else {
      await message.channel.send('**🏳️ اعلام — ما اسم هذا العلم؟ (تعذّر تحميل الصورة)**');
    }

    try {
      const collected = await message.channel.awaitMessages({
        filter: m => !m.author.bot && allAnswers.includes(m.content.trim().toLowerCase()),
        max: 1, time: 20_000, errors: ['time'],
      });
      const winner = collected.first().author;
      ensureUser(winner.id, message.guild.id, winner.username);
      recordGameResult(winner.id, message.guild.id, 'اعلام', 'win', 1);
      await message.channel.send(`**🎉 <@${winner.id}> فاز!\n✅ الجواب: ${flag.name}\n+1 نقطة**`);
    } catch {
      await message.channel.send(`**⏰ انتهى الوقت! العلم كان: ${flag.name}**`);
    }

    activeChannels.delete(channelId);
  }
};
