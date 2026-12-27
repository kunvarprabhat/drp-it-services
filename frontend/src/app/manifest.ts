import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'DRP IT Services',
    short_name: 'DRP IT',
    description:
      'All-in-One Technology, Custom Software, Cloud & Digital Solutions by DRP IT Services.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#ffffff',
    theme_color: '#e8533d',
    categories: ['business', 'technology'],
    icons: [
      {
        src: '/drp-logo-mark.png',
        sizes: '256x256',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/drp-logo-mark.png',
        sizes: '256x256',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
