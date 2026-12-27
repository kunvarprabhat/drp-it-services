import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'DRP IT Services',
    short_name: 'DRP IT',
    description:
      'All-in-One Technology, Custom ERP, Cloud & Digital Solutions by DRP IT Services.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#e8533d',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
