# Voll Solutions — Widget de Contato por Voz (WebRTC STS)

Widget flutuante embeddable (`<voll-voice-widget>` em Shadow DOM) integrado diretamente via **WebRTC nativo** aos 3 provedores Speech-to-Speech:

| Provedor STS | WebRTC Nativo | Fluxo implementado |
| --- | --- | --- |
| **OpenAI Realtime (`gpt-realtime`)** | Sim | Backend gera token efêmero (`POST /v1/realtime/client_secrets`), navegador troca SDP direto com `POST /v1/realtime/calls` e recebe áudio + transcrição via DataChannel `oai-events`. |
| **ElevenLabs (Conversational AI)** | Sim | Backend gera token via `GET /v1/convai/conversation/token` e navegador conecta em WebRTC via `@elevenlabs/client`. |
| **Inworld AI (Realtime STS)** | Sim | Backend busca `GET /v1/realtime/ice-servers` + gera JWT efêmero (`IW1-HMAC-SHA256`), navegador troca SDP direto com `POST /v1/realtime/calls` e usa DataChannel `oai-events`. |

---

## Forma mais fácil de integrar em `vollsolutions.com.br`

1. **Publique este serviço** (Node.js 22 ou `Dockerfile`) em um subdomínio HTTPS, por exemplo `https://voice-widget.vollsolutions.com.br`.
2. **Adicione 1 única tag `<script>`** antes do `</body>` do `vollsolutions.com.br` — ou crie uma tag **HTML Personalizado** no **Google Tag Manager** (sem precisar alterar o código-fonte do site):

```html
<script
  src="https://voice-widget.vollsolutions.com.br/widget/voll-voice-widget.js"
  data-api-base="https://voice-widget.vollsolutions.com.br"
  data-provider="openai"
  data-title="Fale com a Viny"
  data-subtitle="IA de Voz · Voll Solutions"
  data-position="bottom-right"
  data-offset-bottom="92"
  data-accent-color="#0b63f6"
  defer
></script>
```

> **Dica:** `data-offset-bottom="92"` (ou `data-position="bottom-left"`) evita sobreposição com botões flutuantes já existentes (como WhatsApp). Por usar **Shadow DOM**, o CSS do widget não interfere no layout de `vollsolutions.com.br`.

---

## Rodando localmente

```bash
cp .env.example .env
# Preencha a API key de pelo menos 1 provedor (ou teste direto no Modo Demo)
npm install
npm run dev
```

Abra `http://localhost:3000` para acessar o **Sandbox da Voll Solutions**, testar o widget ao vivo e gerar o snippet `<script>` customizado.

---

## Atributos configuráveis (`data-*`)

| Atributo `<script>` | Padrão | Descrição |
| --- | --- | --- |
| `data-api-base` | origem do script | URL base do backend de tokens efêmeros |
| `data-provider` | `openai` | `openai`, `elevenlabs`, `inworld` ou `demo` |
| `data-title` | `Fale com a Viny` | Texto do botão flutuante e título do painel |
| `data-subtitle` | `IA de Voz · Voll Solutions` | Subtítulo no cabeçalho |
| `data-greeting` | Saudação da Viny | Saudação inicial enviada ao conectar (OpenAI/Inworld) |
| `data-position` | `bottom-right` | `bottom-right` ou `bottom-left` |
| `data-offset-bottom` | `24` | Margem inferior em pixels |
| `data-offset-side` | `24` | Margem lateral em pixels |
| `data-accent-color` | `#0b63f6` | Cor principal do widget |
| `data-agent-id` | `ELEVENLABS_AGENT_ID` | Override opcional do Agent ID da ElevenLabs |
| `data-voice` | env padrão | Override opcional da voz (OpenAI / Inworld) |
| `data-model` | env padrão | Override opcional do modelo (OpenAI / Inworld) |
| `data-show-provider-badge` | `true` | Exibe ou oculta o selo do provedor no cabeçalho |

---

## Endpoints do Backend

- `GET /api/sts/status` — lista provedores configurados (sem expor chaves)
- `POST /api/sts/openai/token` — emite token efêmero OpenAI Realtime
- `POST /api/sts/elevenlabs/token` — emite WebRTC conversation token ElevenLabs
- `POST /api/sts/inworld/token` — emite ICE servers + JWT efêmero Inworld AI
- `GET /widget/voll-voice-widget.js` — bundle autocontido do Web Component
