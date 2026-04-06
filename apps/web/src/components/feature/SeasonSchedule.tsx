"use client";

import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { TextReveal } from "@/components/ui/TextReveal";

type SeasonStop = {
  round: string;
  venue: string;
  window: string;
  status: string;
  summary: string;
};

const seasonStops: SeasonStop[] = [
  {
    round: "Round 01",
    venue: "Abertura",
    window: "Janela pronta para data oficial",
    status: "Preview",
    summary: "A home ja comporta countdown, briefing de pista e narrativa de expectativa."
  },
  {
    round: "Round 02",
    venue: "Mid Season Push",
    window: "Espaco para agenda oficial",
    status: "Race Week",
    summary: "Modelo para highlights de classificacao, sprint, corrida e saldo de etapa."
  },
  {
    round: "Round 03",
    venue: "Business Weekend",
    window: "Entrada de hospitality e parceiros",
    status: "Activation",
    summary: "Fim de semana tratado como ativo esportivo e comercial ao mesmo tempo."
  }
];

export function SeasonSchedule() {
  return (
    <section className="season-section section-shell" id="season">
      <ScrollReveal animation="fade-up">
        <div className="section-heading">
          <p className="section-eyebrow">Season Framework</p>
          <TextReveal as="h2">
            Calendario e resultados prontos para receber a temporada oficial.
          </TextReveal>
        </div>
      </ScrollReveal>

      <div className="season-board">
        <ScrollReveal animation="fade-up">
          <div className="season-intro">
            <p>
              Em vez de jogar datas em uma tabela fria, a estrutura trata cada etapa como
              episodio. O bloco abaixo ja esta desenhado para suportar agenda, resultados,
              resumo e ativacao de marca.
            </p>
          </div>
        </ScrollReveal>

        <div className="season-list">
          {seasonStops.map((stop, i) => (
            <ScrollReveal key={stop.round} animation="fade-up" delay={i * 100}>
              <article className="season-card">
                <div className="season-card-head">
                  <p>{stop.round}</p>
                  <span>{stop.status}</span>
                </div>
                <h3>{stop.venue}</h3>
                <strong>{stop.window}</strong>
                <p>{stop.summary}</p>
              </article>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
