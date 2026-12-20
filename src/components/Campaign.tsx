import Link from "next/link";
import { getImageProps } from "next/image";

/**
 * A campaign photo with its words on top. The words are real text (sharp at any
 * size, read by search engines and screen readers), placed where the photo is
 * plain wall: on the left from 640px up, above the model's head on phones.
 */
export type Campaign = {
  /** Public path without its ending: "<photo>-desktop.jpg" (wide) and "<photo>-phone.jpg" (tall) must both exist. */
  photo: string;
  /** What the photo shows, for screen readers. */
  alt: string;
  eyebrow: string;
  title: string;
  /** Second line of the heading: claret, or champagne on a dark photo. */
  accent: string;
  text: string;
  cta: { href: string; label: string };
  /** Text colour: "ink" on a light photo, "cream" on a dark one. */
  tone: "ink" | "cream";
};

/** Pixel sizes of the two photo files. */
export type Shape = { wide: [number, number]; tall: [number, number] };
export const HERO_SHAPE: Shape = { wide: [2400, 1100], tall: [1080, 1800] };
export const BANNER_SHAPE: Shape = { wide: [2400, 900], tall: [1080, 1500] };

/** <picture>: the tall photo on phones, the wide one from 640px up. */
export function CampaignPhoto({ photo, alt, shape, priority = false }: Pick<Campaign, "photo" | "alt"> & { shape: Shape; priority?: boolean }) {
  const common = { alt, sizes: "100vw" };
  const wide = getImageProps({ ...common, src: `${photo}-desktop.jpg`, width: shape.wide[0], height: shape.wide[1] }).props;
  const { srcSet: tall, ...rest } = getImageProps({
    ...common,
    src: `${photo}-phone.jpg`,
    width: shape.tall[0],
    height: shape.tall[1],
  }).props;
  return (
    <picture>
      <source media="(min-width: 640px)" srcSet={wide.srcSet} sizes="100vw" />
      <source srcSet={tall} sizes="100vw" />
      <img
        {...rest}
        alt={alt}
        draggable={false}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        // Very wide screens trim a little height: keep the top, where the face is.
        className="absolute inset-0 h-full w-full object-cover object-[50%_10%]"
      />
    </picture>
  );
}

/**
 * The words and button. Phone sizes follow the screen width, like the photo,
 * so they always end above the model's head. Put it over the photo's link:
 * only the button itself takes clicks.
 */
export function CampaignText({
  campaign: { eyebrow, title, accent, text, cta, tone },
  large = false,
  animate = false,
  ...button
}: {
  campaign: Campaign;
  /** Slider size; otherwise the smaller banner size. */
  large?: boolean;
  animate?: boolean;
} & Pick<React.ComponentProps<typeof Link>, "onClick" | "draggable"> & { "data-slide-link"?: boolean }) {
  const cream = tone === "cream";
  return (
    <div className="pointer-events-none absolute inset-0 flex justify-center px-4 pt-[5.5vw] text-center sm:items-center sm:justify-start sm:px-6 sm:pt-0 sm:text-left lg:pl-[max(5.5rem,calc((100vw-80rem)/2+1.5rem))]">
      <div className={`sm:max-w-[52%] ${cream ? "text-cream" : "text-ink"} ${animate ? "animate-fade-up" : ""}`}>
        <p className={`eyebrow eyebrow-center sm:after:hidden ${cream ? "text-cream" : ""}`}>{eyebrow}</p>
        <h2
          className={`mt-[1.5vw] font-serif text-[length:min(8.6vw,3.3rem)] leading-[1.08] tracking-[-0.015em] sm:mt-[1.1vw] ${
            large ? "sm:text-[length:clamp(1.75rem,4.5vw,4.75rem)]" : "sm:text-[length:clamp(1.75rem,3.6vw,3.5rem)]"
          }`}
        >
          {title}
          <br />
          <em className={`font-normal ${cream ? "text-champagne-soft" : "text-gold"}`}>{accent}</em>
        </h2>
        <p
          className={`mt-[1.5vw] text-[length:clamp(13px,3.85vw,19px)] leading-normal sm:mt-[1.2vw] sm:text-[length:clamp(14px,1.35vw,20px)] ${
            cream ? "text-cream" : "text-ink/80"
          }`}
        >
          {text}
        </p>
        <Link
          {...button}
          href={cta.href}
          className={`pointer-events-auto mt-[3.4vw] min-h-11 sm:mt-[2vw] ${cream ? "btn-light" : "btn-dark"}`}
        >
          {cta.label}
        </Link>
      </div>
    </div>
  );
}
