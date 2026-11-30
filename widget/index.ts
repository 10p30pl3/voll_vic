import { VollVoiceWidgetElement } from './VollVoiceWidget.js';

const TAG_NAME = 'voll-voice-widget';

if (!customElements.get(TAG_NAME)) {
  customElements.define(TAG_NAME, VollVoiceWidgetElement);
}

const SCRIPT_DATA_MAP: Record<string, string> = {
  apiBase: 'api-base',
  provider: 'provider',
  title: 'title',
  subtitle: 'subtitle',
  callButtonLabel: 'call-button-label',
  greeting: 'greeting',
  position: 'position',
  offsetBottom: 'offset-bottom',
  offsetSide: 'offset-side',
  accentColor: 'accent-color',
  logoUrl: 'logo-url',
  whatsappNumber: 'whatsapp-number',
  scheduleWebhookUrl: 'schedule-webhook-url',
  agentId: 'agent-id',
  voice: 'voice',
  model: 'model',
  promptId: 'prompt-id',
  promptVersion: 'prompt-version',
  showProviderBadge: 'show-provider-badge',
};

function autoMountFromScript(): void {
  const currentScript =
    (document.currentScript as HTMLScriptElement | null) ||
    Array.from(document.querySelectorAll('script')).find((s) =>
      s.src.includes('voll-voice-widget')
    );

  if (!currentScript) return;
  if (currentScript.dataset.autoMount === 'false') return;
  if (document.querySelector(TAG_NAME)) return;

  const mount = () => {
    if (document.querySelector(TAG_NAME)) return;
    const el = document.createElement(TAG_NAME) as VollVoiceWidgetElement;

    if (!currentScript.dataset.apiBase && currentScript.src) {
      try {
        el.setAttribute('api-base', new URL(currentScript.src).origin);
      } catch {
        // ignore invalid URL
      }
    }

    for (const [dataKey, attrName] of Object.entries(SCRIPT_DATA_MAP)) {
      const val = currentScript.dataset[dataKey];
      if (val !== undefined) {
        el.setAttribute(attrName, val);
      }
    }

    document.body.appendChild(el);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  } else {
    mount();
  }
}

autoMountFromScript();

export { VollVoiceWidgetElement };
