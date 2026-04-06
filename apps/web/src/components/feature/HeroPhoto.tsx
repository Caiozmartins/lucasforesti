import Image from "next/image";

export function HeroPhoto() {
  return (
    <Image
      src="/images/3.png"
      alt="Retrato de Lucas Foresti em macacao de corrida"
      fill
      sizes="(max-width: 900px) 90vw, 28vw"
      className="hero-asset hero-asset-photo"
    />
  );
}
