import Image from "next/image";

export function HeroHelmetWireframe() {
  return (
    <Image
      src="/images/2.png"
      alt="Capacete de Lucas Foresti em tratamento grafico monocromatico"
      fill
      sizes="(max-width: 900px) 90vw, 42vw"
      className="hero-asset hero-asset-wire"
    />
  );
}
