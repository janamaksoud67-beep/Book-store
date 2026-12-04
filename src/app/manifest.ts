import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'فيحاء — متاجر طرابلس',
    short_name: 'فيحاء',
    description: 'تصفّح متاجر طرابلس واطلب مباشرة مع توصيل سريع.',
    lang: 'ar',
    dir: 'rtl',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#F3EDE3',
    theme_color: '#8C3B2E',
    categories: ['shopping', 'food', 'lifestyle'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'السلة', url: '/cart' },
      { name: 'طلباتي', url: '/orders' },
    ],
  };
}
