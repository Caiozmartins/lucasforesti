"use client";

import { useEffect, useState } from "react";

import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { cn } from "@/utils/cn";

type Chapter = {
  id: string;
  label: string;
  title: string;
  copy: string;
  highlight: string;
  stat: string;
};

const chapters: Chapter[] = [
  {
    id: "chapter-track",
    label: "Chapter 01",
    title: "Performance precisa ser lida como historia, nao como tabela.",
    copy:
      "Cada etapa precisa entrar como capitulo de temporada, com ritmo, expectativa, classificacao, corrida e leitura de evolucao.",
    highlight: "Resultados, retrospectiva e contexto visual prontos para scroll editorial.",
    stat: "01 / ritmo de temporada"
  },
  {
    id: "chapter-image",
    label: "Chapter 02",
    title: "O capacete vira icone. O piloto vira linguagem visual.",
    copy:
      "A marca do Lucas nasce da tensao entre objeto tecnico e presenca humana: detalhes do capacete, retratos, uniforme e materiais de bastidor.",
    highlight: "Hover, parallax e composicao em camadas para valorizar o acervo visual.",
    stat: "02 / imagem com profundidade"
  },
  {
    id: "chapter-business",
    label: "Chapter 03",
    title: "Parceiro nao compra espaco. Compra associacao de imagem.",
    copy:
      "A area comercial precisa explicar o valor do projeto em termos de alcance, presenca em pista, conteudo e hospitalidade, com leitura clara de ativo.",
    highlight: "Deck comercial, prova social e pacotes de ativacao dentro da mesma narrativa.",
    stat: "03 / conversa de negocio"
  }
];

export function StoryChapters() {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>("[data-story-step]"));
    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        if (!visible) return;

        const nextIndex = Number(visible.target.getAttribute("data-step-index"));
        if (!Number.isNaN(nextIndex)) {
          setActiveIndex(nextIndex);
        }
      },
      {
        threshold: [0.35, 0.55, 0.75]
      }
    );

    elements.forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, []);

  const activeChapter = chapters[activeIndex] ?? chapters[0];
  const progress = `${((activeIndex + 1) / chapters.length) * 100}%`;

  return (
    <section className="story-rail section-shell" id="chapters">
      <ScrollReveal as="aside" animation="slide-left" className="story-sidebar">
        <div className="story-sidebar-inner">
          <p className="section-eyebrow">Scroll Chapters</p>
          <h2>{activeChapter.title}</h2>
          <p className="story-sidebar-copy">{activeChapter.copy}</p>

          <div className="story-progress">
            <span style={{ height: progress }} />
          </div>

          <div className="story-highlight">
            <strong>{activeChapter.stat}</strong>
            <p>{activeChapter.highlight}</p>
          </div>
        </div>
      </ScrollReveal>

      <div className="story-steps">
        {chapters.map((chapter, index) => (
          <article
            key={chapter.id}
            id={chapter.id}
            data-story-step
            data-step-index={index}
            className={cn("story-step", activeIndex === index && "is-active")}
          >
            <p className="section-eyebrow">{chapter.label}</p>
            <h3>{chapter.title}</h3>
            <p>{chapter.copy}</p>
            <span>{chapter.highlight}</span>
          </article>
        ))}
      </div>
    </section>
  );
}
