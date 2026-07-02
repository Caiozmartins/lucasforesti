# Mídia do projeto — onde colocar cada arquivo

Os **vídeos não são versionados no git** (excedem o limite de 100MB do GitHub).
Ao clonar o repositório, você precisa adicioná-los manualmente nos caminhos abaixo
para o site funcionar completo em dev.

## Vídeos (adicionar manualmente)

Criar a pasta `apps/web/public/videos/` e colocar:

| Arquivo | Caminho | Usado em | Tamanho aprox. |
|---------|---------|----------|----------------|
| `cockpit.mp4` | `apps/web/public/videos/cockpit.mp4` | Seção de vídeo do cockpit (referenciado no código como `/videos/cockpit.mp4`) | ~123 MB |
| `1.mp4` | `apps/web/public/videos/1.mp4` | Reserva/experimentos (não referenciado no código atualmente) | ~43 MB |

> Onde conseguir: peça os arquivos originais ao dono do repositório (Caio / Lucas Foresti).

## Imagens (já vêm com o repositório)

As imagens são pequenas e **estão versionadas no git** — nada a fazer após o clone:

- `apps/web/public/images/` — logos (`logo.svg`, `logoNome.svg`, `logoNomeAntigo.png`), hero (`1.png`, `3.svg`, `carroSemfundo.png`, `subheader.svg`)
- `apps/web/public/images/gallery/` — fotos da galeria horizontal (JPGs)

## Se o vídeo estiver faltando

O site sobe normalmente sem os vídeos; apenas a seção do cockpit ficará
sem o vídeo de fundo (requisição 404 para `/videos/cockpit.mp4`).
