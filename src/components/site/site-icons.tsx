import * as React from "react";

type IconProps = { className?: string; title?: string };

function Svg({
  className,
  title,
  children,
  viewBox = "0 0 64 64",
}: IconProps & { children: React.ReactNode; viewBox?: string }) {
  return (
    <svg
      viewBox={viewBox}
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {children}
    </svg>
  );
}

/** Shine on top of a 3D-looking badge. */
function Shine({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-shine`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect
        x="6"
        y="5"
        width="52"
        height="28"
        rx="14"
        fill={`url(#${id}-shine)`}
      />
    </>
  );
}

export function InstagramIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <defs>
        <radialGradient id="ig-g" cx="0.3" cy="1.05" r="1.2">
          <stop offset="0" stopColor="#ffd776" />
          <stop offset="0.25" stopColor="#f9a43a" />
          <stop offset="0.5" stopColor="#ee2a7b" />
          <stop offset="0.8" stopColor="#9b2fd6" />
          <stop offset="1" stopColor="#5b51d8" />
        </radialGradient>
      </defs>
      <rect x="4" y="4" width="56" height="56" rx="16" fill="url(#ig-g)" />
      <Shine id="ig" />
      <rect
        x="17"
        y="17"
        width="30"
        height="30"
        rx="9"
        fill="none"
        stroke="#fff"
        strokeWidth="4"
      />
      <circle
        cx="32"
        cy="32"
        r="7.5"
        fill="none"
        stroke="#fff"
        strokeWidth="4"
      />
      <circle cx="41.5" cy="22.5" r="2.4" fill="#fff" />
    </Svg>
  );
}

export function YouTubeIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <defs>
        <linearGradient id="yt-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff4e45" />
          <stop offset="1" stopColor="#d70f0f" />
        </linearGradient>
      </defs>
      <rect x="4" y="12" width="56" height="40" rx="13" fill="url(#yt-g)" />
      <rect
        x="8"
        y="14"
        width="48"
        height="16"
        rx="8"
        fill="#fff"
        opacity="0.18"
      />
      <path d="M27 23.5v17l14.5-8.5z" fill="#fff" />
    </Svg>
  );
}

export function GoogleIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <circle cx="32" cy="32" r="28" fill="#fff" />
      <g transform="translate(14 14) scale(0.75)">
        <path
          fill="#EA4335"
          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
        />
        <path
          fill="#4285F4"
          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
        />
        <path
          fill="#FBBC05"
          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
        />
        <path
          fill="#34A853"
          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
        />
      </g>
    </Svg>
  );
}

export function FacebookIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <defs>
        <linearGradient id="fb-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b8dff" />
          <stop offset="1" stopColor="#0a5be0" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="28" fill="url(#fb-g)" />
      <ellipse cx="32" cy="18" rx="20" ry="10" fill="#fff" opacity="0.16" />
      <path
        d="M35.5 60V39h7l1.1-8.2h-8.1v-5.2c0-2.4.7-4 4.1-4h4.3v-7.3c-.8-.1-3.3-.3-6.3-.3-6.2 0-10.4 3.8-10.4 10.7v6.1h-7V39h7v21z"
        fill="#fff"
      />
    </Svg>
  );
}

export function PlayIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <defs>
        <linearGradient id="pl-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a855f7" />
          <stop offset="0.55" stopColor="#7c14f5" />
          <stop offset="1" stopColor="#ec09b5" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="56" height="56" rx="18" fill="url(#pl-g)" />
      <Shine id="pl" />
      <path d="M26 21.5v21l17-10.5z" fill="#fff" />
    </Svg>
  );
}

export function ThumbIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <defs>
        <linearGradient id="th-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd54a" />
          <stop offset="1" stopColor="#ffa000" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="28" fill="url(#th-g)" />
      <ellipse cx="32" cy="18" rx="19" ry="9" fill="#fff" opacity="0.25" />
      <path
        d="M18 30h7v17h-7zM28 46V30l7-12c2.2 0 3.6 1.6 3.3 3.8L37.5 28H45c2.3 0 3.9 2.1 3.3 4.3l-3 11c-.4 1.6-1.9 2.7-3.5 2.7z"
        fill="#fff"
      />
    </Svg>
  );
}

/** The GoViral logo: a purple play button. */
export function LogoMark({ className }: { className?: string }) {
  return <PlayIcon className={className} />;
}

export function Sparkle({
  className,
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} aria-hidden>
      <path
        d="M12 0c.7 6.2 5.8 11.3 12 12-6.2.7-11.3 5.8-12 12-.7-6.2-5.8-11.3-12-12C6.2 11.3 11.3 6.2 12 0z"
        fill="currentColor"
      />
    </svg>
  );
}
