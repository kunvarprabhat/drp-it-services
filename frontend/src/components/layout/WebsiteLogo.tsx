import Link from 'next/link';

export function WebsiteLogoMark({
  dark = false,
  className = 'h-10 w-10',
}: {
  dark?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 100 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M72 34 C56 18, 22 14, 15 30 C11 39, 14 48, 21 55"
        stroke={dark ? '#e2e8f0' : '#263238'}
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <circle
        cx="76"
        cy="38"
        r="6.5"
        fill={dark ? '#0f172a' : '#ffffff'}
        stroke={dark ? '#e2e8f0' : '#263238'}
        strokeWidth="5"
      />
      <path
        d="M12 52 L25 60 L27 45 Z"
        fill={dark ? '#e2e8f0' : '#263238'}
      />
      <path
        d="M27 36 C25 58, 32 82, 48 84 C58 85, 65 78, 70 68"
        stroke="#3b8fd4"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <circle
        cx="27"
        cy="30"
        r="6.5"
        fill={dark ? '#0f172a' : '#ffffff'}
        stroke="#3b8fd4"
        strokeWidth="5"
      />
      <path d="M62 68 L74 62 L75 76 Z" fill="#3b8fd4" />
      <path
        d="M49 69 C68 59, 88 38, 81 21 C76 11, 66 10, 56 12"
        stroke="#e8533d"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <circle
        cx="44"
        cy="71"
        r="6.5"
        fill={dark ? '#0f172a' : '#ffffff'}
        stroke="#e8533d"
        strokeWidth="5"
      />
      <path d="M59 5 L47 13 L60 20 Z" fill="#e8533d" />
    </svg>
  );
}

export default function WebsiteLogo({
  dark = false,
  size = 'md',
  href = '/',
}: {
  dark?: boolean;
  size?: 'sm' | 'md' | 'lg';
  href?: string;
}) {
  const iconSize =
    size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-10 w-10';
  const textSize =
    size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <Link href={href} className="group inline-flex items-center gap-2.5">
      <WebsiteLogoMark
        dark={dark}
        className={`${iconSize} shrink-0 transition-transform duration-200 group-hover:scale-105`}
      />
      <span className={`${textSize} font-bold tracking-tight text-[#e8533d]`}>
        DRP IT Services
      </span>
    </Link>
  );
}
