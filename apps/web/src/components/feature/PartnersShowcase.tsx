"use client";

import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { TextReveal } from "@/components/ui/TextReveal";

type PartnerPillar = {
  title: string;
  copy: string;
};

const pillars: PartnerPillar[] = [
  {
    title: "Branding em pista",
    copy: "Ativacao em capacete, macacao, carro, hospitality e conteudo de fim de semana."
  },
  {
    title: "Narrativa digital",
    copy: "Campanhas, bastidores e distribuicao de imagem com consistencia visual."
  },
  {
    title: "Relacionamento",
    copy: "Oportunidade de experiencia, proximidade com o universo do esporte e prova social."
  }
];

const deliverables = [
  "estrutura para deck comercial",
  "bloco de logos e categorias de parceria",
  "espaco para numeros de alcance e exposicao",
  "CTA pronto para formulario, WhatsApp ou representante"
];

export function PartnersShowcase() {
  return (
    <section className="partners-showcase section-shell" id="partners">
      <ScrollReveal animation="fade-up">
        <div className="section-heading">
          <p className="section-eyebrow">Partners</p>
          <TextReveal as="h2">
            Uma secao pensada para vender associacao de imagem, nao banner.
          </TextReveal>
        </div>
      </ScrollReveal>

      <div className="partners-shell">
        <div className="partner-pillars">
          {pillars.map((pillar, i) => (
            <ScrollReveal key={pillar.title} animation="fade-up" delay={i * 100}>
              <article className="partner-pillar">
                <h3>{pillar.title}</h3>
                <p>{pillar.copy}</p>
              </article>
            </ScrollReveal>
          ))}
        </div>

        <ScrollReveal animation="fade-up" delay={150}>
          <div className="partner-deck">
            <p className="section-eyebrow">Commercial Stack</p>
            <h3>O site passa a funcionar como extensao do deck comercial.</h3>

            <div className="partner-list">
              {deliverables.map((item) => (
                <p key={item}>{item}</p>
              ))}
            </div>

            <a className="button-primary" href="#top">
              Voltar ao hero
            </a>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
