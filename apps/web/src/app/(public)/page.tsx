"use client";

import Image from "next/image";
import type { PointerEvent } from "react";

import { Footer } from "@/components/layout/Footer";
import { HelmetZoomSection } from "@/components/feature/HelmetZoomSection";
import { PartnersShowcase } from "@/components/feature/PartnersShowcase";
import { SeasonSchedule } from "@/components/feature/SeasonSchedule";
import { StoryChapters } from "@/components/feature/StoryChapters";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { TextReveal } from "@/components/ui/TextReveal";
import type { SpotlightCard } from "@/types";
import { cn } from "@/utils/cn";

const spotlightCards: SpotlightCard[] = [
  {
    eyebrow: "On Track",
    title: "Calendario, resultados e progresso de temporada",
    copy:
      "Uma secao para tratar performance como narrativa visual, com proximas etapas, retrospectiva e leitura rapida da carreira.",
    href: "#on-track",
    cta: "Explorar pista"
  },
  {
    eyebrow: "Off Track",
    title: "Campanhas, bastidores e identidade do piloto",
    copy:
      "O site precisa mostrar Lucas como ativo editorial e comercial, nao apenas como atleta em competicao.",
    href: "#off-track",
    cta: "Explorar imagem"
  },
  {
    eyebrow: "Partners",
    title: "Uma vitrine premium para patrocinadores",
    copy:
      "A proposta visual abre espaco para credibilidade, prova social e conversao de oportunidades comerciais.",
    href: "#partners",
    cta: "Explorar marca"
  }
];

export default function HomePage() {
  return (
    <>
      <main className="page-shell">
        <HelmetZoomSection />

        <section className="manifesto-grid section-shell" id="manifesto">
          <ScrollReveal animation="fade-up">
            <div className="section-heading">
              <p className="section-eyebrow">Manifesto</p>
              <TextReveal as="h2">
                Inspiracao em Landon Norris, mas com uma linguagem mais tecnica, densa e
                centrada no universo Lucas Foresti.
              </TextReveal>
            </div>
          </ScrollReveal>

          <ScrollReveal animation="fade-up" delay={120}>
            <div className="manifesto-panel">
              <p>
                O site deixa de ser portfolio. Ele vira uma plataforma de marca pessoal com
                comportamento cinematografico, blocos editoriais e leitura comercial.
              </p>
              <p>
                A home deve fazer o usuario sentir o peso da identidade do piloto antes mesmo
                de ler todas as informacoes.
              </p>
            </div>
          </ScrollReveal>
        </section>

        <section className="cards-grid section-shell" id="on-track">
          {spotlightCards.map((card, i) => (
            <ScrollReveal key={card.title} animation="fade-up" delay={i * 100}>
              <article className="spotlight-card">
                <p className="section-eyebrow">{card.eyebrow}</p>
                <h3>{card.title}</h3>
                <p>{card.copy}</p>
                <a href={card.href}>{card.cta}</a>
              </article>
            </ScrollReveal>
          ))}
        </section>

        <StoryChapters />

        <SeasonSchedule />

        <section className="gallery-story section-shell" id="off-track">
          <ScrollReveal animation="fade-up">
            <div className="section-heading">
              <p className="section-eyebrow">Image System</p>
              <TextReveal as="h2">
                Hover reativo, profundidade visual e leitura em camadas.
              </TextReveal>
            </div>
          </ScrollReveal>

          <div className="gallery-grid">
            <InteractiveImageCard
              className="gallery-card-large"
              bottomSrc="/images/3.png"
              src="/images/2.png"
              alt="Tratamento grafico do capacete de Lucas Foresti"
              hoverSrc="/images/1.png"
              eyebrow="Helmet"
              title="O capacete funciona como simbolo central da marca."
              reactive={false}
            />
            <InteractiveImageCard
              src="/images/2.png"
              alt="Tratamento grafico do capacete de Lucas Foresti"
              eyebrow="Graphic Layer"
              title="A versao monocromatica abre espaco para transicoes e overlays."
              reactive={false}
            />
            <InteractiveImageCard
              className="gallery-card-photo"
              src="/images/3.png"
              alt="Lucas Foresti em retrato de estudio"
              eyebrow="Portrait"
              title="A imagem do piloto entra como contrapeso humano ao objeto icone."
            />
          </div>
        </section>

        <PartnersShowcase />

        <section className="closing-section section-shell">
          <ScrollReveal animation="fade-up">
            <div className="section-heading">
              <p className="section-eyebrow">Proximo passo</p>
              <TextReveal as="h2">
                Agora a home ja tem estrutura para crescer em conteudo oficial, resultados,
                patrocinadores e paginas dedicadas.
              </TextReveal>
            </div>
          </ScrollReveal>

          <ScrollReveal animation="fade-up" delay={120}>
            <div className="closing-copy">
              <p>
                O comportamento ja esta definido: scroll com ritmo, imagens com resposta ao
                mouse e uma composicao que trata Lucas Foresti como marca premium de atleta.
              </p>
            </div>
          </ScrollReveal>
        </section>
      </main>

      <Footer />
    </>
  );
}

type InteractiveImageCardProps = {
  className?: string;
  bottomSrc?: string;
  src: string;
  alt: string;
  hoverSrc?: string;
  eyebrow: string;
  title: string;
  reactive?: boolean;
};

function InteractiveImageCard({
  className,
  bottomSrc,
  src,
  alt,
  hoverSrc,
  eyebrow,
  title,
  reactive = true
}: InteractiveImageCardProps) {
  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;

    event.currentTarget.style.setProperty("--cursor-x", x.toFixed(3));
    event.currentTarget.style.setProperty("--cursor-y", y.toFixed(3));
  };

  const handlePointerLeave = (event: PointerEvent<HTMLElement>) => {
    if (!hoverSrc) {
      event.currentTarget.style.setProperty("--cursor-x", "0.5");
      event.currentTarget.style.setProperty("--cursor-y", "0.5");
    }
  };

  // Always track cursor when hoverSrc is present (for spotlight); tilt only when reactive
  const needsCursorTracking = reactive || !!hoverSrc;

  return (
    <article
      className={cn(
        "gallery-card",
        !reactive && "gallery-card-static",
        hoverSrc && "gallery-card-has-hover-image",
        className
      )}
      onPointerMove={needsCursorTracking ? handlePointerMove : undefined}
      onPointerLeave={needsCursorTracking ? handlePointerLeave : undefined}
    >
      <div className="image-card-shell">
        {bottomSrc ? (
          <Image
            src={bottomSrc}
            alt=""
            fill
            sizes="(max-width: 900px) 100vw, 48vw"
            className="image-card-image image-card-image-bottom"
          />
        ) : null}
        <Image
          src={src}
          alt={alt}
          fill
          sizes="(max-width: 900px) 100vw, 48vw"
          className={cn("image-card-image", bottomSrc && "image-card-image-middle")}
        />
        {hoverSrc ? (
          <Image
            src={hoverSrc}
            alt=""
            fill
            sizes="(max-width: 900px) 100vw, 48vw"
            className="image-card-image image-card-image-hover"
          />
        ) : null}
      </div>
      <div className="image-card-copy">
        <p className="section-eyebrow">{eyebrow}</p>
        <h3>{title}</h3>
      </div>
    </article>
  );
}
