import Image from "next/image";

type HeroHelmetColoredProps = {
  priority?: boolean;
};

export function HeroHelmetColored({ priority = false }: HeroHelmetColoredProps) {
  return (
    <Image
      src="/images/1.png"
      alt="Capacete colorido de Lucas Foresti"
      fill
      priority={priority}
      sizes="(max-width: 900px) 90vw, 42vw"
      className="hero-asset hero-asset-color"
    />
  );
}
