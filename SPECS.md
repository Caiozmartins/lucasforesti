# SPECS — Lucas Foresti

Especificações do projeto. **Leia este arquivo antes de qualquer alteração no
código.** Ele define o fluxo de trabalho, os padrões web/mobile e as regras de
performance que toda mudança deve seguir.

---

## 1. Visão geral

Site de marca pessoal do piloto Lucas Foresti — página única com experiência
visual pesada em animação e WebGL (capacete com reveal interativo, galeria de
fotos, seções de patrocinadores).

**Stack:**

| Camada | Tecnologia |
|--------|-----------|
| Framework | Next.js 15 (App Router) + React 19 |
| Linguagem | TypeScript 5.6 (estrito — `tsc --noEmit` deve passar sempre) |
| 3D / shaders | Three.js |
| Animação de scroll | GSAP + ScrollTrigger |
| Animação de partículas | anime.js (sempre via `import()` dinâmico) |
| Estilos | Tailwind + `src/styles/globals.css` (classes BEM para as seções) |
| Monorepo | pnpm workspaces + Turbo — app principal em `apps/web` |

**Comandos** (na raiz):

```bash
pnpm dev     # dev server em localhost:3000 (acessível na LAN p/ testar no celular)
pnpm build   # build de produção
pnpm lint    # eslint
```

---

## 2. Fluxo de branches

```
main      ← produção. Só recebe merge da develop, quando aprovado visualmente.
develop   ← integração. Base para toda feature nova.
feat/*    ← uma feature por branch, criada a partir da develop.
fix/*     ← correções, mesma regra.
```

Regras:

1. **Nunca commitar direto na `main`.**
2. Nova feature: `git checkout develop && git pull && git checkout -b feat/nome-curto`
3. Terminou: push + PR **para a `develop`**.
4. Release: PR `develop` → `main` depois de testar desktop **e** mobile.
5. Mensagens de commit em inglês, imperativas, descrevendo o *porquê*
   (padrão já usado no histórico: "Add...", "Fix...", "Tighten...").

---

## 3. Padrão responsivo web/mobile (OBRIGATÓRIO)

O site tem **duas experiências distintas**, não um layout fluido único.
Breakpoint único em **1024px** (`(max-width: 1024px)` = mobile).

### 3.1 Detecção de viewport

- Em componentes React: hook `src/hooks/useViewport.ts` → retorna
  `"mobile" | "desktop"`. É SSR-safe (inicia como `desktop` e troca após o
  mount). **Não criar outros mecanismos de detecção** — se precisar do
  breakpoint em JS puro, reutilize a mesma query de 1024px.
- Em CSS: media queries alinhadas ao mesmo 1024px em `globals.css`.

### 3.2 Variantes de componente

Toda seção visual complexa tem **dois componentes irmãos**:

```
src/components/feature/NomeDaSecao.tsx         ← desktop
src/components/feature/NomeDaSecaoMobile.tsx   ← mobile
```

Exemplo existente: `HorizontalGallery.tsx` / `HorizontalGalleryMobile.tsx`.

Ao alterar uma seção, **verifique sempre se a mudança se aplica às duas
variantes**. Mudança só no desktop deve ser justificada no PR.

### 3.3 Montagem adiada (anti-crash do ScrollTrigger)

Componentes que usam GSAP pin **não podem** montar e desmontar na troca de
viewport durante o primeiro paint — o ScrollTrigger envolve o elemento num
`pin-spacer` no DOM real e o React quebra com `removeChild ... not a child`.

Padrão obrigatório (já aplicado em `app/(public)/page.tsx`):

```tsx
const [mounted, setMounted] = useState(false);
useEffect(() => setMounted(true), []);
// ...só renderizar a variante depois de `mounted === true`
```

### 3.4 Interação touch vs cursor

- Desktop: efeitos seguem o cursor (`PointerEvent`).
- Mobile: o equivalente é o **toque** (brush no WebGL) + hint visual
  (`CreatureCursor` com prop `mobile`).
- Detectar touch com `matchMedia("(pointer: coarse)")`, nunca por user-agent.
- O viewport da página é travado (sem zoom/pinch) via `layout.tsx` — não
  adicionar handlers que dependam de zoom.

---

## 4. Regras de performance WebGL / animação

Todo canvas Three.js novo DEVE seguir o padrão de `HorizontalGalleryMobile.tsx`:

1. **`renderer.setPixelRatio(1)`** no mobile (máx. 2 no desktop).
2. **Cap de FPS** no mobile (24fps via acumulador de tempo no rAF).
3. **Pausar quando fora da viewport** — `IntersectionObserver` seta uma flag
   `visible`; o loop de rAF continua rodando mas não renderiza.
4. **Cleanup completo** no return do `useEffect`: `cancelAnimationFrame`,
   `observer.disconnect()`, remover listeners, `material.dispose()`,
   `renderer.dispose()`.
5. Shaders compartilhados vivem em `src/shaders/` (ex.: `noiseBackground.ts`
   exporta `BG_VS` / `BG_FS`) — **não duplicar GLSL inline** em componentes.
6. anime.js sempre com `import()` dinâmico dentro do `useEffect` (não entra no
   bundle inicial).
7. Listeners de scroll sempre `{ passive: true }`.

---

## 5. Dados e mídia

### 5.1 Galeria — fonte única de verdade

Os dados das fotos da galeria vivem em **`src/data/galleryImages.ts`**
(src, label, dimensões, alinhamento). As variantes desktop e mobile devem
consumir esse arquivo. **Não criar arrays locais duplicados** dentro dos
componentes.

> Estado atual: `HorizontalGalleryMobile.tsx` ainda tem um array local com
> labels placeholder ("TITULO 4"–"TITULO 8") — dívida técnica a unificar.
> Labels placeholder NUNCA devem ir para a `main`.

### 5.2 Vídeos e imagens

- **Vídeos NÃO são versionados** (excedem o limite de 100MB do GitHub).
  Ficam em `apps/web/public/videos/` (gitignored). Após clonar, siga
  **`apps/web/public/MEDIA.md`** para saber onde colocar cada arquivo.
- **Imagens** são versionadas em `apps/web/public/images/` — manter cada
  arquivo abaixo de ~8MB; acima disso, comprimir antes de commitar.
- Nomes de arquivo de mídia: sem espaços nem parênteses.
- Sempre usar `next/image` com `sizes` correto — nunca `<img>`.

---

## 6. Estrutura de pastas relevante

```
apps/web/src/
├── app/(public)/page.tsx      # página única — orquestra as seções
├── app/layout.tsx             # metadata, viewport lock, tema
├── components/feature/        # seções e efeitos (variantes desktop/mobile)
├── components/layout/         # Header, Footer
├── components/ui/             # primitivas reutilizáveis (TextReveal, ScrollReveal)
├── data/                      # dados estáticos (galleryImages.ts)
├── hooks/                     # useViewport, useIsMobile, useScrollReveal...
├── shaders/                   # GLSL compartilhado
├── styles/globals.css         # estilos globais + classes BEM das seções
└── utils/                     # helpers puros (helmetPlacement.ts, cn.ts)
```

---

## 7. Checklist antes de abrir PR

- [ ] `npx tsc --noEmit` passa sem erros (rodar em `apps/web`)
- [ ] `pnpm lint` passa
- [ ] Testado no desktop (Chrome) **e** no mobile real ou DevTools ≤1024px
- [ ] Mudança visual aplicada/considerada nas **duas** variantes da seção
- [ ] Canvas novo segue as regras da seção 4 (pixelRatio, FPS cap, pause, dispose)
- [ ] Nenhum label/asset placeholder indo para a develop
- [ ] Nenhum arquivo de mídia >100MB commitado (vídeos ficam fora do git)
