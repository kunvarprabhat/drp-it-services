import Image from 'next/image';
import Link from 'next/link';

export default function WebsiteLogo({
  dark = false,
  size = 'md',
  href = '/',
}: {
  dark?: boolean;
  size?: 'sm' | 'md' | 'lg';
  href?: string;
}) {
  const dim = size === 'sm' ? 32 : size === 'lg' ? 48 : 40;
  const textSize =
    size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <Link href={href} className="group inline-flex items-center gap-2.5">
      <Image
        src="/drp-logo-mark.png"
        alt="DRP IT Services logo"
        width={dim}
        height={dim}
        priority
        className={`shrink-0 transition-transform duration-200 group-hover:scale-105 ${
          dark ? 'rounded-xl bg-white p-1 shadow-xs' : ''
        }`}
      />
      <span className={`${textSize} font-bold tracking-tight text-[#e8533d]`}>
        DRP IT Services
      </span>
    </Link>
  );
}
