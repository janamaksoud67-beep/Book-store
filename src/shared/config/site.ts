export const SITE = {
  name: 'فيحاء',
  nameEn: 'Fayhaa',
  url: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  adminWhatsapp: process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || '96181400899',
  wishMoneyPhone: process.env.NEXT_PUBLIC_WISH_MONEY_PHONE || '81400899',
  defaultSubFee: 10,
  timeZone: 'Asia/Beirut',
} as const;
