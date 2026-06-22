import { makeEmbed, COLORS } from '../utils/embeds.js';

export default {
  name: 'العاب',
  aliases: ['games', 'الالعاب'],
  description: 'قائمة الألعاب',

  async execute(message) {
    await message.channel.send({
      embeds: [makeEmbed({
        title: '🎮 ألعاب السيرفر',
        color: COLORS.primary,
        description:
          '### ألعاب السيرفر\n' +
          '`-` روليت\n' +
          '`-` xo\n' +
          '`-` مافيا\n' +
          '`-` كراسي\n' +
          '`-` حجرة\n' +
          '`-` عجلة\n' +
          '`-` ريبلكا\n\n' +
          '### ألعاب فردية\n' +
          '`-` زر\n' +
          '`-` اسرع\n' +
          '`-` اعلام\n' +
          '`-` اعكس\n' +
          '`-` اكشف\n\n' +
          '### النقاط\n' +
          '`-` نقاطي\n' +
          '`-` تحويل @شخص كمية\n' +
          '`-` add @شخص كمية',
        footer: 'اكتب - مع اسم اللعبة لتبدأ!',
      })]
    });
  }
};
