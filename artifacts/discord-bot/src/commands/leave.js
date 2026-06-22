import { getVoiceConnection } from '@discordjs/voice';
import { EmbedBuilder } from 'discord.js';

export default {
  name: 'leave',
  aliases: ['طلع', 'اطلع', 'خروج-فويس'],
  cooldown: 3,

  async execute(message, args, client) {
    const guild = message.guild;
    if (!guild) return;

    const connection = getVoiceConnection(guild.id);
    if (!connection) {
      return message.reply({
        embeds: [new EmbedBuilder().setColor(0xFF6B6B).setDescription('❌ البوت مو في أي فويس!')],
      });
    }

    connection.destroy();
    return message.reply({
      embeds: [new EmbedBuilder().setColor(0x00D2D3).setDescription('✅ طلعت من الفويس!')],
    });
  },
};
