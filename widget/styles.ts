export const WIDGET_STYLES = `
:host {
  --voll-accent: #e6274e;
  --voll-accent-hover: #cc1e42;
  --voll-accent-soft: #fff1f4;
  --voll-accent-border: #f4a4b5;
  --voll-accent-text: #9f1239;
  --voll-whatsapp: #1ea853;
  --voll-whatsapp-hover: #178e44;
  --voll-cyan: #00b4d8;
  --voll-surface: #faf9f7;
  --voll-card: #ffffff;
  --voll-border: #e6e2dc;
  --voll-input-border: #cbd5e1;
  --voll-text: #111827;
  --voll-text-muted: #57534e;
  --voll-danger: #ef4444;
  --voll-danger-hover: #dc2626;
  --voll-radius: 22px;
  --voll-shadow: 0 22px 50px -12px rgba(15, 23, 42, 0.2), 0 4px 16px -4px rgba(15, 23, 42, 0.08);
  --voll-font: 'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;

  all: initial;
  font-family: var(--voll-font);
  color: var(--voll-text);
  position: fixed;
  z-index: 2147483000;
  bottom: var(--voll-offset-bottom, 24px);
  right: var(--voll-offset-side, 24px);
}

:host([position="bottom-left"]) {
  right: auto;
  left: var(--voll-offset-side, 24px);
}

* {
  box-sizing: border-box;
}

.voll-root {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 10px;
}

:host([position="bottom-left"]) .voll-root {
  align-items: flex-start;
}

/* Shared Card Container */
.voll-card {
  width: 384px;
  max-width: calc(100vw - 24px);
  background: var(--voll-surface);
  border: 1px solid var(--voll-border);
  border-radius: var(--voll-radius);
  box-shadow: var(--voll-shadow);
  overflow: hidden;
  transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease;
}

/* Avatar */
.voll-avatar {
  width: 50px;
  height: 50px;
  border-radius: 999px;
  background: #ffffff;
  border: 1px solid var(--voll-border);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  overflow: hidden;
}

.voll-avatar.sm {
  width: 42px;
  height: 42px;
}

.voll-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* =========================================================================
   VIEW 1: LAUNCHER CARD (Falar + WhatsApp)
   ========================================================================= */
.voll-launcher-card {
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.voll-launcher-head {
  display: flex;
  align-items: center;
  gap: 12px;
}

.voll-launcher-meta {
  min-width: 0;
  flex: 1;
}

.voll-launcher-title {
  margin: 0;
  font-size: 16.5px;
  font-weight: 800;
  color: var(--voll-text);
  letter-spacing: -0.02em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.voll-launcher-sub {
  margin: 2px 0 0;
  font-size: 13px;
  color: var(--voll-text-muted);
  display: flex;
  align-items: center;
  gap: 6px;
}

.voll-launcher-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.voll-cta-voice {
  min-height: 76px;
  padding: 12px 14px;
  border: none;
  border-radius: 16px;
  background: var(--voll-accent);
  color: #ffffff;
  font-family: var(--voll-font);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.25;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  text-align: center;
  cursor: pointer;
  transition: background-color 150ms ease, transform 150ms ease;
}

.voll-cta-voice:hover {
  background: var(--voll-accent-hover);
  transform: translateY(-1px);
}

.voll-cta-whatsapp {
  min-height: 76px;
  padding: 12px 14px;
  border: 1.5px solid var(--voll-border);
  border-radius: 16px;
  background: var(--voll-card);
  color: var(--voll-text);
  font-family: var(--voll-font);
  font-size: 14.5px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
  transition: border-color 150ms ease, background-color 150ms ease, transform 150ms ease;
}

.voll-cta-whatsapp:hover {
  border-color: #cbd5e1;
  background: #ffffff;
  transform: translateY(-1px);
}

.voll-launcher-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 2px;
  font-size: 12px;
  color: var(--voll-text-muted);
}

.voll-link-btn {
  background: none;
  border: none;
  padding: 0;
  font-family: var(--voll-font);
  font-size: 13px;
  font-weight: 700;
  color: var(--voll-text);
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.voll-link-btn.muted {
  font-weight: 600;
  color: var(--voll-text-muted);
}

.voll-link-btn:hover {
  color: var(--voll-accent);
}

/* =========================================================================
   MINIMIZED PILL (when user minimizes voice call or card)
   ========================================================================= */
.voll-mini-pill {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  height: 52px;
  padding: 0 18px 0 10px;
  border: 1px solid var(--voll-border);
  border-radius: 999px;
  background: var(--voll-card);
  color: var(--voll-text);
  font-family: var(--voll-font);
  font-size: 13.5px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: var(--voll-shadow);
  transition: transform 160ms ease;
}

.voll-mini-pill:hover {
  transform: translateY(-2px);
}

.voll-mini-pill.is-live {
  background: var(--voll-accent);
  border-color: transparent;
  color: #ffffff;
}

/* =========================================================================
   COMMON PANEL HEADER (Back / Avatar / Title / Close)
   ========================================================================= */
.voll-panel-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 16px 16px 14px;
  border-bottom: 1px solid var(--voll-border);
}

.voll-panel-head.clean {
  border-bottom: none;
  padding-bottom: 8px;
}

.voll-sq-btn {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  border: 1px solid var(--voll-border);
  background: var(--voll-card);
  color: var(--voll-text);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color 140ms ease, border-color 140ms ease;
}

.voll-sq-btn:hover {
  background: #f1f5f9;
  border-color: #cbd5e1;
}

.voll-panel-title-wrap {
  min-width: 0;
  flex: 1;
}

.voll-panel-title {
  margin: 0;
  font-size: 16px;
  font-weight: 800;
  color: var(--voll-text);
  letter-spacing: -0.02em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.voll-panel-sub {
  margin: 2px 0 0;
  font-size: 12.5px;
  color: var(--voll-text-muted);
  line-height: 1.35;
}

.voll-wa-number-row {
  margin-top: 4px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--voll-text);
  white-space: nowrap;
}

.voll-copy-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 8px;
  border-radius: 7px;
  border: 1px solid var(--voll-border);
  background: var(--voll-card);
  color: var(--voll-text-muted);
  font-family: var(--voll-font);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease;
}

.voll-copy-btn:hover {
  background: #f1f5f9;
  color: var(--voll-text);
  border-color: #cbd5e1;
}

.voll-copy-btn.copied {
  background: #dcfce7;
  border-color: #86efac;
  color: #166534;
}

/* =========================================================================
   VIEW 2: VOICE CALL (Em chamada + Transcrição ao vivo + Agendar)
   ========================================================================= */
.voll-voice-status-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.voll-bars {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 22px;
}

.voll-bar {
  width: 3px;
  height: 6px;
  border-radius: 999px;
  background: var(--voll-cyan);
  transition: height 90ms ease;
}

.voll-timer {
  font-size: 13px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--voll-text-muted);
}

.voll-voice-body {
  padding: 14px 18px 16px;
  border-bottom: 1px solid var(--voll-border);
}

.voll-section-heading {
  margin: 0 0 10px;
  font-size: 14px;
  font-weight: 800;
  color: var(--voll-text);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.voll-status-pill {
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  background: #f1f5f9;
  color: var(--voll-text-muted);
}

.voll-status-pill.live {
  background: #dcfce7;
  color: #166534;
}

.voll-status-pill.speaking {
  background: #e0f2fe;
  color: #0369a1;
}

.voll-status-pill.connecting {
  background: #fef3c7;
  color: #92400e;
}

.voll-transcript {
  min-height: 92px;
  max-height: 210px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.voll-transcript-empty {
  margin: auto 0;
  text-align: center;
  padding: 16px 8px;
  font-size: 13.5px;
  color: var(--voll-text-muted);
  line-height: 1.45;
}

.voll-msg {
  max-width: 88%;
  padding: 8px 12px;
  border-radius: 14px;
  font-size: 13px;
  line-height: 1.45;
}

.voll-msg.assistant {
  align-self: flex-start;
  background: var(--voll-card);
  border: 1px solid var(--voll-border);
  color: var(--voll-text);
  border-bottom-left-radius: 4px;
}

.voll-msg.user {
  align-self: flex-end;
  background: var(--voll-accent);
  color: #ffffff;
  border-bottom-right-radius: 4px;
}

.voll-msg-role {
  display: block;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  opacity: 0.72;
  margin-bottom: 2px;
}

.voll-error-box {
  margin-bottom: 10px;
  padding: 10px 12px;
  border-radius: 12px;
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #991b1b;
  font-size: 12.5px;
  line-height: 1.4;
}

.voll-text-form {
  display: flex;
  gap: 6px;
  margin-top: 10px;
}

.voll-text-input {
  flex: 1;
  height: 36px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid var(--voll-input-border);
  background: var(--voll-card);
  color: var(--voll-text);
  font-family: var(--voll-font);
  font-size: 12.5px;
  outline: none;
}

.voll-text-input:focus {
  border-color: var(--voll-accent);
}

.voll-send-btn {
  height: 36px;
  padding: 0 12px;
  border: none;
  border-radius: 10px;
  background: var(--voll-text);
  color: #ffffff;
  font-family: var(--voll-font);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.voll-voice-controls {
  padding: 14px 18px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.voll-circle-group {
  display: flex;
  align-items: center;
  gap: 10px;
}

.voll-circle-btn {
  width: 48px;
  height: 48px;
  border-radius: 999px;
  border: 1.5px solid var(--voll-border);
  background: var(--voll-card);
  color: var(--voll-text);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 140ms ease, transform 140ms ease;
}

.voll-circle-btn:hover {
  background: #f1f5f9;
}

.voll-circle-btn.muted {
  background: #fef2f2;
  border-color: #fecaca;
  color: var(--voll-danger);
}

.voll-circle-btn.hangup {
  border: none;
  background: var(--voll-danger);
  color: #ffffff;
}

.voll-circle-btn.hangup:hover {
  background: var(--voll-danger-hover);
}

.voll-circle-btn.call-start {
  border: none;
  background: var(--voll-accent);
  color: #ffffff;
}

.voll-circle-btn.call-start:hover {
  background: var(--voll-accent-hover);
}

.voll-vdivider {
  width: 1px;
  height: 28px;
  background: var(--voll-border);
  margin: 0 2px;
}

.voll-voice-links {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}

/* =========================================================================
   VIEW 3 & 4: FORMS (WhatsApp + Agendar reunião)
   ========================================================================= */
.voll-form-body {
  padding: 8px 18px 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: min(560px, calc(100vh - 120px));
  overflow-y: auto;
}

.voll-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.voll-field label {
  font-size: 13px;
  font-weight: 700;
  color: var(--voll-text);
}

.voll-field input {
  height: 42px;
  padding: 0 14px;
  border-radius: 12px;
  border: 1.5px solid var(--voll-input-border);
  background: var(--voll-card);
  color: var(--voll-text);
  font-family: var(--voll-font);
  font-size: 14px;
  outline: none;
  transition: border-color 140ms ease;
}

.voll-field input:focus {
  border-color: var(--voll-accent);
}

.voll-submit-whatsapp {
  height: 48px;
  margin-top: 4px;
  border: none;
  border-radius: 14px;
  background: var(--voll-whatsapp);
  color: #ffffff;
  font-family: var(--voll-font);
  font-size: 15px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
  transition: background-color 150ms ease;
}

.voll-submit-whatsapp:hover {
  background: var(--voll-whatsapp-hover);
}

.voll-submit-accent {
  height: 48px;
  margin-top: 4px;
  border: none;
  border-radius: 14px;
  background: var(--voll-accent);
  color: #ffffff;
  font-family: var(--voll-font);
  font-size: 15px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
  transition: background-color 150ms ease;
}

.voll-submit-accent:hover {
  background: var(--voll-accent-hover);
}

/* Schedule Day & Time Pickers */
.voll-picker-label {
  font-size: 13px;
  font-weight: 800;
  color: var(--voll-text);
  margin: 2px 0 4px;
}

.voll-carousel-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.voll-arrow-btn {
  width: 30px;
  height: 44px;
  border-radius: 10px;
  border: 1px solid var(--voll-border);
  background: var(--voll-card);
  color: var(--voll-text);
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.voll-arrow-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.voll-slot-grid {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.voll-slot-btn {
  padding: 9px 6px;
  border-radius: 12px;
  border: 1.5px solid var(--voll-border);
  background: var(--voll-card);
  color: var(--voll-text);
  font-family: var(--voll-font);
  font-size: 13px;
  font-weight: 700;
  text-align: center;
  cursor: pointer;
  line-height: 1.25;
  transition: border-color 140ms ease, background-color 140ms ease, color 140ms ease;
}

.voll-slot-btn .day-name {
  display: block;
  font-size: 11.5px;
  font-weight: 600;
  opacity: 0.85;
}

.voll-slot-btn.selected {
  border-color: var(--voll-accent);
  background: var(--voll-accent-soft);
  color: var(--voll-accent-text);
}

.voll-success-box {
  padding: 16px;
  border-radius: 14px;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  color: #166534;
  font-size: 13.5px;
  line-height: 1.5;
}

.voll-success-box strong {
  display: block;
  font-size: 15px;
  margin-bottom: 4px;
}

@media (max-width: 480px) {
  :host {
    bottom: var(--voll-offset-bottom, 14px);
    right: var(--voll-offset-side, 12px);
  }
  :host([position="bottom-left"]) {
    left: var(--voll-offset-side, 12px);
  }
  .voll-card {
    width: calc(100vw - 24px);
  }
}
`;
