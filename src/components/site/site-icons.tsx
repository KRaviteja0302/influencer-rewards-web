/* eslint-disable @next/next/no-img-element -- small local WebP files; plain <img> keeps the page light */
import * as React from "react";

type IconProps = { className?: string; title?: string };

/** One of the 3D pictures in public/assets/images. Decorative unless a title is given. */
export function Pic({
  name,
  className,
  title,
  eager,
}: IconProps & { name: string; eager?: boolean }) {
  return (
    <img
      src={`/assets/images/${name}.webp`}
      alt={title ?? ""}
      aria-hidden={title ? undefined : true}
      className={`object-contain ${className ?? ""}`}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
    />
  );
}

export const InstagramIcon = (p: IconProps) => (
  <Pic name="instagram-3d" {...p} />
);
export const YouTubeIcon = (p: IconProps) => <Pic name="youtube-3d" {...p} />;
export const GoogleIcon = (p: IconProps) => <Pic name="google-3d" {...p} />;
export const FacebookIcon = (p: IconProps) => <Pic name="facebook-3d" {...p} />;
export const PlayIcon = (p: IconProps) => <Pic name="play-3d" {...p} />;
export const ThumbIcon = (p: IconProps) => <Pic name="thumbs-up" {...p} />;

/** The GoViral logo: the purple play button. */
export function LogoMark({ className }: { className?: string }) {
  return <Pic name="goviral-logo" title="GoViral" className={`rounded-xl ${className ?? ""}`} eager />;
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
