export const COLORS = {
  primary: 0x2B2D31,
  success: 0x57F287,
  error: 0xFF6B6B,
  warning: 0xFEE75C,
  gold: 0xF1C40F,
  purple: 0x9B59B6,
  blue: 0x3498DB,
  red: 0xE74C3C,
  green: 0x2ECC71,
  orange: 0xE67E22,
  dark: 0x23272A,
  teal: 0x1ABC9C,
  game: 0x2B2D31,
};

export function makeEmbed({ title, description, color, fields, footer, thumbnail, image, author, timestamp }) {
  const embed = { color: color ?? COLORS.primary };
  if (title) embed.title = title;
  if (description) embed.description = description;
  if (fields) embed.fields = fields;
  if (footer) embed.footer = typeof footer === 'string' ? { text: footer } : footer;
  if (thumbnail) embed.thumbnail = { url: thumbnail };
  if (image) embed.image = { url: image };
  if (author) embed.author = typeof author === 'string' ? { name: author } : author;
  if (timestamp) embed.timestamp = new Date().toISOString();
  return embed;
}
