# Mapa de Implementação — Responsividade Lucas Foresti

> Plano passo-a-passo para tornar o site verdadeiramente responsivo (desktop / tablet / mobile), inspirado em landonorris.com.

## Visão geral

| Fase | Foco | Risco | Bugs corrigidos |
|------|------|-------|-----------------|
| **1** | Fundação iOS/viewport | Baixo | URL bar jitter, zoom incorreto, padding mobile |
| **2** | Consistência helmet/subheader | Médio | Desalinhamento canvas em tablet, subheader em landscape |
| **3** | Suporte real a tablet | Alto (refactor) | Layout quebrado entre 769–1100px |
| **4** | Polish mobile pequeno | Baixo | iPhone SE, telas < 360px |

---

## FASE 1 — Fundação (correções rápidas, alto impacto)

### Fix 1.1 — Meta viewport explícito
**Arquivo:** `apps/web/src/app/layout.tsx`

**Mudança:**
```ts
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover", // permite usar safe-area-inset no notch
};
```

**Melhoria:** Garante que iOS Safari não renderize em "modo desktop zoomed". Habilita `env(safe-area-inset-*)` para iPhones com notch. Sem isso, o Next.js não emite o `<meta name="viewport">` correto.

---

### Fix 1.2 — Substituir `100vh` por `100svh` / `100dvh`
**Arquivos:** `apps/web/src/styles/globals.css`

**Locais a mudar:**
- `.helmet-zoom-scroll { height: 300vh }` → `300svh`
- `.helmet-zoom-sticky { height: 100vh }` → `100svh`
- `.subheader-content { height: 100vh }` → `100svh`
- `.subheader-bg-canvas { height: 100vh }` → `100svh`
- `.hg-sticky { height: 100vh }` → `100svh`
- `.signature-scroll__sticky { height: 100vh }` → `100svh`
- `.hero-shell { min-height: 220vh }` → `220svh`

**Melhoria:** Elimina o "URL bar jitter" do iOS Safari. `100vh` no iOS inclui a barra de URL recolhida — quando ela aparece/some, o layout pula. `100svh` (small viewport height) é a altura mínima estável; `100dvh` (dynamic) acompanha a UI. Já existe um `100svh` no `.hero-cursor-reveal` mobile, então só estamos generalizando o padrão.

---

### Fix 1.3 — Paddings mobile com `clamp()`
**Arquivo:** `apps/web/src/styles/globals.css`

**Mudanças:**
```css
.hg-mobile {
  /* antes: padding: 12vh 1.25rem 8vh */
  padding: clamp(4rem, 10svh, 8rem) 1.25rem clamp(3rem, 8svh, 6rem);
  gap: clamp(3rem, 6svh, 5rem); /* antes: 6vh */
}
```

**Melhoria:** Em iPhone SE (height 667px) o `12vh` topo era 80px (apertado); em Pixel 7 Pro (915px) era 110px (espaçoso demais). `clamp()` mantém um intervalo razoável independente do device.

---

## FASE 2 — Consistência (bugs reais)

### Fix 2.1 — Sincronizar critério mobile entre JS e CSS
**Arquivos:**
- `apps/web/src/components/feature/HeroBackground.tsx` (linhas 14-25)
- `apps/web/src/components/feature/HelmetZoomSection.tsx` (linhas 10-17)
- `apps/web/src/styles/globals.css` (`@media (max-width: 768px)`)

**Problema atual:** O JS decide `coverByHeight = contAR <= SRC_IMG_AR` (aspect ratio), mas o CSS decide por `max-width: 768px`. Em iPad mini (769×1024) o JS aplica regra mobile mas o CSS aplica desktop → canvas WebGL do capacete fica desalinhado da foto de fundo.

**Mudança:** Adicionar uma media query intermediária e fazer o JS consultar `window.matchMedia` em vez de calcular por aspect ratio:

```ts
// HeroBackground.tsx
const MOBILE_MQ = "(max-width: 1024px)";
function isMobileViewport() {
  return typeof window !== "undefined" && window.matchMedia(MOBILE_MQ).matches;
}
// Usar isMobileViewport() em vez de coverByHeight para escolher
// MOBILE_FRAME_SCALE / MOBILE_FRAME_TRANSLATE_VH
```

E no CSS, mover as regras `.hero-bg-frame { transform: translateY(18vh) }` etc. para `@media (max-width: 1024px)`.

**Melhoria:** Elimina a "janela morta" 769–1024px onde JS e CSS divergem. iPad e tablets passam a alinhar visor + canvas corretamente.

---

### Fix 2.2 — Subheader responsivo
**Arquivo:** `apps/web/src/styles/globals.css`

**Adicionar dentro do `@media (max-width: 768px)` existente:**
```css
.subheader-content {
  height: auto;
  min-height: 100svh;
  padding: 6vh 1.25rem 4vh;
  flex-direction: column;
  align-items: center;
}

.subheader-image {
  height: auto;
  width: min(85vw, 320px);
  max-height: 70svh;
}
```

**Melhoria:** Hoje o `.subheader-image` tem `height: 75vh` fixo em todas as telas. Em iPhone landscape (height 375px) a imagem tem 281px e fica ilegível. Em portrait normal, 75vh é OK mas a imagem fica grudada na esquerda por `align-items: flex-start`. A nova regra centraliza no mobile e usa `min()` para cap.

---

### Fix 2.3 — Logo central e header no tablet
**Arquivo:** `apps/web/src/styles/globals.css`

**Adicionar:**
```css
@media (max-width: 1024px) and (min-width: 769px) {
  .hero-logo-center {
    width: clamp(180px, 28vw, 320px);
  }
  .site-header {
    padding: 1.25rem 1.5rem;
  }
}
```

**Melhoria:** Hoje o logo central no tablet usa o tamanho desktop (provavelmente fixo em px). Vai escalar suavemente entre mobile e desktop.

---

## FASE 3 — Suporte real a tablet (refactor)

### Fix 3.1 — Hook `useViewport` substituindo `useIsMobile`
**Arquivo novo:** `apps/web/src/hooks/useViewport.ts`
**Arquivo modificado:** `apps/web/src/app/(public)/page.tsx`

**Implementação:**
```ts
// useViewport.ts
"use client";
import { useEffect, useState } from "react";

export type Viewport = "mobile" | "tablet" | "desktop";

const MOBILE_MQ = "(max-width: 768px)";
const TABLET_MQ = "(min-width: 769px) and (max-width: 1024px)";

export function useViewport(): Viewport {
  const [vp, setVp] = useState<Viewport>("desktop");
  useEffect(() => {
    const m = window.matchMedia(MOBILE_MQ);
    const t = window.matchMedia(TABLET_MQ);
    const update = () => {
      if (m.matches) setVp("mobile");
      else if (t.matches) setVp("tablet");
      else setVp("desktop");
    };
    update();
    m.addEventListener("change", update);
    t.addEventListener("change", update);
    return () => {
      m.removeEventListener("change", update);
      t.removeEventListener("change", update);
    };
  }, []);
  return vp;
}
```

**Uso em `page.tsx`:**
```tsx
const vp = useViewport();
// tablet usa a variante mobile (vertical) — é mais legível e evita
// o GSAP pin horizontal quebrar em iPad
const useMobileGallery = vp === "mobile" || vp === "tablet";
```

**Melhoria:** Substitui a "decisão binária" desktop/mobile por uma decisão de 3 camadas. Tablet passa a usar a galeria vertical (que é mais legível e mais estável que GSAP ScrollTrigger pinning em touch devices). Mantém `useIsMobile` por compat se algum componente ainda usar — ou apaga se for migração total.

---

### Fix 3.2 — Breakpoint tablet no CSS
**Arquivo:** `apps/web/src/styles/globals.css`

**Adicionar bloco completo `@media (min-width: 769px) and (max-width: 1024px)`** para:
- Reduzir `font-size` clamps superiores (ex.: `.intro-copy h1` cap em `clamp(3.5rem, 9vw, 5.5rem)`)
- Ajustar `.page-shell { padding: 0 1.5rem 4rem }`
- Ajustar `.hg-mobile` específico para tablet (talvez `padding: 8svh 3rem` e items com `width: 65%`)
- `.subheader-image { height: 60svh; width: auto }`

**Melhoria:** Cobre o gap atual entre `max-width: 768px` e desktop. Hoje em iPad portrait (768×1024) o site é renderizado como desktop apertado.

---

### Fix 3.3 — Limpar `@media (max-width: 1100px)` morta
**Arquivo:** `apps/web/src/styles/globals.css` linhas 909-955

**Mudança:** Remover ou esvaziar — todas as classes que essa media query referencia (`.intro-overlay`, `.hero-sticky`, `.manifesto-grid`, `.story-rail`, `.season-section`, `.gallery-story`, `.partners-showcase`, `.closing-section`, `.cards-grid`, `.season-list`, `.partners-shell`, `.partner-pillars`, `.story-sidebar-inner`, `.gallery-card-large`) são de componentes **deletados** (`StoryChapters`, `SeasonSchedule`, `PartnersShowcase` foram removidos no git status atual). É código morto.

**Melhoria:** ~50 linhas a menos no CSS, sem efeito visual. Remove confusão de manutenção.

---

## FASE 4 — Polish para telas pequenas

### Fix 4.1 — Breakpoint extra-small (≤ 480px)
**Arquivo:** `apps/web/src/styles/globals.css`

**Adicionar:**
```css
@media (max-width: 480px) {
  .hg-mobile__item--offset-right,
  .hg-mobile__item--offset-left {
    width: 88%;  /* antes: 78% — mais respiro em telas estreitas */
  }
  .hg-mobile { padding-left: 1rem; padding-right: 1rem; }
  .site-header { padding: 1rem; }
  .intro-copy h1 { font-size: clamp(2.6rem, 14vw, 4rem); }
}
```

**Melhoria:** iPhone SE (375px) e Galaxy A14 (360px) ganham respiro. As labels deixam de quase tocar a borda.

---

### Fix 4.2 — `safe-area-inset` para iPhone com notch
**Arquivo:** `apps/web/src/styles/globals.css`

**Adicionar no `@media (max-width: 768px)`:**
```css
.site-header {
  padding-top: max(1.25rem, env(safe-area-inset-top));
  padding-left: max(1.25rem, env(safe-area-inset-left));
  padding-right: max(1.25rem, env(safe-area-inset-right));
}
.page-shell {
  padding-left: max(1rem, env(safe-area-inset-left));
  padding-right: max(1rem, env(safe-area-inset-right));
}
```

**Melhoria:** Em iPhone 14+ landscape, o notch hoje cobre conteúdo. `env(safe-area-inset-*)` (ativado pelo `viewportFit: "cover"` da Fase 1) recua o conteúdo.

---

## Ordem de execução recomendada

1. **Fase 1 inteira** — todos os fixes são triviais e independentes. Pode rodar em uma única passada.
2. **Fase 2.1 + 2.2** juntas — corrige os dois bugs visuais mais visíveis (helmet desalinhado, subheader em landscape).
3. **Fase 2.3** — pequeno polish.
4. **Fase 3.3** primeiro (limpa o CSS), depois **3.1 + 3.2** juntas — habilita tablet.
5. **Fase 4** por último — polish final.

## Devices que ficarão corretos após o plano

| Device | Largura | Altura | Hoje | Após plano |
|--------|---------|--------|------|------------|
| iPhone SE | 375 | 667 | OK (apertado) | ✅ |
| iPhone 14 | 390 | 844 | ✅ | ✅ |
| iPhone 14 Pro Max | 430 | 932 | ✅ | ✅ |
| iPhone 14 landscape | 844 | 390 | ❌ desktop apertado | ✅ |
| iPad mini | 768 | 1024 | ⚠️ desalinhado | ✅ |
| iPad portrait | 820 | 1180 | ❌ desktop apertado | ✅ |
| iPad landscape | 1180 | 820 | ⚠️ borderline | ✅ |
| MacBook 13" | 1280 | 800 | ✅ | ✅ |
| Desktop FHD | 1920 | 1080 | ✅ | ✅ |
| Desktop 4K | 3840 | 2160 | ✅ (sem cap) | ✅ |

---

## Arquivos que serão tocados (resumo)

| Arquivo | Fixes |
|---------|-------|
| `apps/web/src/app/layout.tsx` | 1.1 |
| `apps/web/src/styles/globals.css` | 1.2, 1.3, 2.2, 2.3, 3.2, 3.3, 4.1, 4.2 |
| `apps/web/src/components/feature/HeroBackground.tsx` | 2.1, 5.1, 5.2, 5.3, 5.4 |
| `apps/web/src/components/feature/HelmetZoomSection.tsx` | 2.1 |
| `apps/web/src/components/feature/SubheaderSection.tsx` | 5.1, 5.3, 5.5 |
| `apps/web/src/hooks/useViewport.ts` (novo) | 3.1 |
| `apps/web/src/app/(public)/page.tsx` | 3.1 |

**Total:** 7 arquivos, 1 novo.

---

## FASE 5 — Background animado no mobile (bugs WebGL)

### Fix 5.1 — Corrigir aspect ratio no shader Perlin noise
**Arquivos:** `HeroBackground.tsx` (`BG_FS`), `SubheaderSection.tsx` (`BG_FS`)

**Problema:** O shader amostra `cnoise(vec3(vUv*2.0, ...))` onde `vUv` é 0→1 nos dois eixos. Em portrait mobile, os blobs ficam ~2× mais altos que largos — as linhas parecem esticadas verticalmente. Esse é o "estranho" principal que você vê.

**Mudança:** Multiplicar `vUv` pelo aspect ratio antes de samplear:
```glsl
// Antes:
float noise = abs(cnoise(vec3(vUv*2.0, timeDelta+(detail * 0.5))));

// Depois:
vec2 aspectUv = vUv * vec2(resolution.x / resolution.y, 1.0) * 2.0;
float noise = abs(cnoise(vec3(aspectUv, timeDelta+(detail * 0.5))));
```

(O shader já tem `uniform vec2 resolution` declarado e sendo atualizado no resize — só não estava sendo usado no sampling.)

**Melhoria:** Os blobs/linhas do noise mantêm proporção correta em qualquer aspect ratio. Em mobile portrait deixa de parecer "esticado/borrado".

---

### Fix 5.2 — Reveal automático do capacete no mobile
**Arquivo:** `HeroBackground.tsx`

**Problema:** No mobile não há cursor, o `CreatureCursor` está em `display: none`, e o reveal só acontece com touchmove deliberado sobre o visor. Resultado: o capacete fica eternamente mascarado pelo noise.

**Mudança:** Detectar mobile e fazer um auto-reveal animado: na primeira renderização no mobile, simular um "trail" varrendo a área do visor em ~1.2s usando uma timeline interna. Algo como:

```ts
const isMobile = window.matchMedia("(max-width: 1024px)").matches;
if (isMobile) {
  // Auto-reveal: anima um "fake cursor" cobrindo a área do visor
  const startT = performance.now();
  const DURATION = 1400;
  const autoSweep = (now: number) => {
    const t = Math.min(1, (now - startT) / DURATION);
    const { w, h } = getSize();
    const hp = computeHelmetPlacement(w, h);
    // Spiral/sweep dentro da bounding box do visor
    const cx = hp.x + hp.size / 2;
    const cy = hp.y + hp.size * 0.4;
    const angle = t * Math.PI * 4;
    const r = (1 - t) * hp.size * 0.4;
    targetMouse.x = cx + Math.cos(angle) * r;
    targetMouse.y = cy + Math.sin(angle) * r;
    smoothMouse.x = targetMouse.x;
    smoothMouse.y = targetMouse.y;
    mouseInside = true;
    if (t < 1) requestAnimationFrame(autoSweep);
  };
  // Dispara assim que o helmet texture carregar
  requestAnimationFrame(autoSweep);
}
```

**Melhoria:** No mobile o capacete se revela sozinho assim que a página carrega, sem depender de touch. Mantém a "magia" do reveal sem exigir interação que ninguém vai descobrir num celular.

---

### Fix 5.3 — Não recriar a máscara em todo resize
**Arquivos:** `HeroBackground.tsx` (função `resize`), `SubheaderSection.tsx`

**Problema:** Toda vez que o iOS Safari mostra/esconde a barra de URL, `window.innerHeight` muda e dispara `resize` → o `helmetMaskCtx.fillRect(0,0,...)` zera a máscara → o capacete some de novo. E o canvas é redimensionado, causando flicker.

**Mudança:**
1. Guardar o último `w, h` e só executar o resize de verdade se a **largura mudar > 1px ou a altura mudar > 80px** (a barra de URL costuma ser ~60-80px). Pequenas mudanças de altura são ignoradas.
2. Quando o resize for executado, **preservar a máscara existente** antes de limpar:
```ts
const oldMask = helmetMaskCanvas.transferToImageBitmap?.() || (() => {
  const tmp = document.createElement("canvas");
  tmp.width = helmetMaskCanvas.width;
  tmp.height = helmetMaskCanvas.height;
  tmp.getContext("2d")!.drawImage(helmetMaskCanvas, 0, 0);
  return tmp;
})();
// resize canvases
helmetMaskCtx.fillStyle = "#000";
helmetMaskCtx.fillRect(0, 0, w, h);
helmetMaskCtx.drawImage(oldMask as CanvasImageSource, 0, 0, w, h);
```

3. Usar `ResizeObserver` no container em vez de `window.resize` — só dispara quando o **container** muda, não a janela inteira.

**Melhoria:** Elimina o "flicker" da máscara durante o scroll do iOS. Reveal não é desfeito a cada interação com a barra de URL.

---

### Fix 5.4 — Cap pixelRatio mais agressivo no mobile
**Arquivo:** `HeroBackground.tsx`

**Mudança:**
```ts
const isMobile = window.matchMedia("(max-width: 1024px)").matches;
const pixelRatio = isMobile
  ? Math.min(window.devicePixelRatio, 1.5)
  : Math.min(window.devicePixelRatio, 2);
bgRenderer.setPixelRatio(pixelRatio);
hRenderer.setPixelRatio(pixelRatio);
```

**Melhoria:** iPhones com DPR=3 hoje renderizam Perlin noise em ~4× pixels. Cap em 1.5 reduz ~60% da carga GPU → animação volta a 60 FPS no mobile, sem trêmida.

---

### Fix 5.5 — Subheader: canvas não fixed no mobile
**Arquivo:** `apps/web/src/styles/globals.css`

**Mudança:**
```css
@media (max-width: 1024px) {
  .subheader-bg-canvas {
    position: absolute; /* não fixed */
    height: 100%;
  }
}
```

E em `SubheaderSection.tsx`, no resize, usar `canvas.parentElement.offsetWidth/Height` em vez de `window.innerWidth/Height`.

**Melhoria:** No iOS, `position: fixed` com `100vh` é o pior caso possível: o canvas pisca a cada scroll. Usando `position: absolute` com altura do parent, o canvas fica "preso" ao section e não reage à barra de URL.

---

### Fix 5.6 — Pausar render quando fora do viewport (Hero)
**Arquivo:** `HeroBackground.tsx`

**Mudança:** O `HorizontalGallery` já usa `IntersectionObserver` para pausar render quando sai do viewport. O `HeroBackground` **não pausa** — fica rodando WebGL para sempre, mesmo depois do usuário scrollar para baixo. Adicionar:

```ts
let visible = true;
const io = new IntersectionObserver(
  ([entry]) => { visible = !!entry?.isIntersecting; },
  { threshold: 0 }
);
io.observe(container);

// no animate():
if (!visible) return; // skip render
```

**Melhoria:** Bateria mobile dura ~2× mais. Quando o usuário scrolla para a galeria/subheader, o hero para de queimar GPU.

---

## Ordem revisada de execução

1. **Fase 1** (rápidos)
2. **Fase 5.1** (aspect ratio do shader) — **fix mais visível, alto impacto, baixo risco**
3. **Fase 5.3** (preservar máscara no resize) — para o flicker
4. **Fase 5.2** (auto-reveal mobile) — restaura a "mágica" do reveal
5. **Fase 5.4 + 5.5 + 5.6** (otimização performance/posicionamento)
6. **Fase 2.1, 2.2, 2.3** (consistência helmet/subheader)
7. **Fase 3** (tablet)
8. **Fase 4** (polish small screens)
