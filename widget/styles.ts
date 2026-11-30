export const WIDGET_STYLES = `
:host {
  --voll-accent: #0b63f6;
  --voll-accent-hover: #0952cc;
  --voll-accent-soft: rgba(11, 99, 246, 0.1);
  --voll-surface: #ffffff;
  --voll-surface-muted: #f8fafc;
  --voll-border: #e2e8f0;
  --voll-text: #0f172a;
  --voll-text-muted: #64748b;
  --voll-danger: #dc2626;
  --voll-danger-hover: #b91c1c;
  --voll-success: #16a34a;
  --voll-radius: 18px;
  --voll-shadow: 0 20px 50px -12px rgba(15, 23, 42, 0.22), 0 4px 14px -4px rgba(15, 23, 42, 0.08);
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
  gap: 12px;
}

:host([position="bottom-left"]) .voll-root {
  align-items: flex-start;
}

/* Launcher Pill */
.voll-launcher {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  height: 54px;
  padding: 0 18px 0 14px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 999px;
  background: var(--voll-accent);
  color: #ffffff;
  font-family: var(--voll-font);
  font-size: 14px;
  font-weight: 600;
  letter-spacing: -0.01em;
  cursor: pointer;
  box-shadow: 0 12px 30px -6px rgba(11, 99, 246, 0.45), 0 2px 8px rgba(15, 23, 42, 0.12);
  transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1), background-color 150ms ease, box-shadow 180ms ease;
}

.voll-launcher:hover {
  background: var(--voll-accent-hover);
  transform: translateY(-2px);
  box-shadow: 0 16px 34px -6px rgba(11, 99, 246, 0.52), 0 4px 10px rgba(15, 23, 42, 0.14);
}

.voll-launcher:active {
  transform: translateY(0);
}

.voll-launcher-icon {
  width: 30px;
  height: 30px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  position: relative;
}

.voll-launcher-dot {
  position: absolute;
  top: -1px;
  right: -1px;
  width: 9px;
  height: 9px;
  border-radius: 999px;
  background: #4ade80;
  border: 2px solid var(--voll-accent);
  display: none;
}

.voll-launcher.is-live .voll-launcher-dot {
  display: block;
}

/* Panel */
.voll-panel {
  width: 372px;
  max-width: calc(100vw - 24px);
  max-height: min(590px, calc(100vh - 110px));
  background: var(--voll-surface);
  border: 1px solid var(--voll-border);
  border-radius: var(--voll-radius);
  box-shadow: var(--voll-shadow);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  opacity: 0;
  transform: translateY(12px) scale(0.97);
  pointer-events: none;
  transition: opacity 200ms ease, transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

.voll-panel.is-open {
  opacity: 1;
  transform: translateY(0) scale(1);
  pointer-events: auto;
}

/* Header */
.voll-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 18px;
  background: var(--voll-surface);
  border-bottom: 1px solid var(--voll-border);
}

.voll-header-left {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.voll-avatar {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: var(--voll-accent);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 16px;
  flex-shrink: 0;
  position: relative;
}

.voll-avatar-status {
  position: absolute;
  bottom: -2px;
  right: -2px;
  width: 11px;
  height: 11px;
  border-radius: 999px;
  background: #94a3b8;
  border: 2px solid #ffffff;
  transition: background-color 180ms ease;
}

.voll-avatar-status.connected {
  background: var(--voll-success);
}

.voll-avatar-status.connecting {
  background: #f59e0b;
}

.voll-avatar-status.error {
  background: var(--voll-danger);
}

.voll-title-group {
  min-width: 0;
}

.voll-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  line-height: 1.25;
  color: var(--voll-text);
  letter-spacing: -0.015em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.voll-subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  color: var(--voll-text-muted);
  display: flex;
  align-items: center;
  gap: 6px;
}

.voll-provider-chip {
  display: inline-flex;
  align-items: center;
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--voll-surface-muted);
  border: 1px solid var(--voll-border);
  font-size: 10.5px;
  font-weight: 600;
  color: var(--voll-text-muted);
}

.voll-icon-btn {
  width: 32px;
  height: 32px;
  border-radius: 10px;
  border: none;
  background: transparent;
  color: var(--voll-text-muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease;
  flex-shrink: 0;
}

.voll-icon-btn:hover {
  background: var(--voll-surface-muted);
  color: var(--voll-text);
}

/* Voice Stage */
.voll-stage {
  padding: 16px 18px 14px;
  background: linear-gradient(180deg, #f8fafc 0%, #ffffff 100%);
  border-bottom: 1px solid var(--voll-border);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.voll-wave-canvas {
  width: 100%;
  height: 56px;
  display: block;
}

.voll-stage-meta {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: var(--voll-text-muted);
}

.voll-status-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  color: var(--voll-text);
}

.voll-status-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: #cbd5e1;
}

.voll-status-dot.listening {
  background: var(--voll-success);
}

.voll-status-dot.speaking {
  background: var(--voll-accent);
}

.voll-status-dot.thinking,
.voll-status-dot.connecting {
  background: #f59e0b;
}

.voll-timer {
  font-variant-numeric: tabular-nums;
  font-weight: 500;
  color: var(--voll-text-muted);
}

/* Error Banner */
.voll-error {
  margin: 12px 16px 0;
  padding: 10px 12px;
  border-radius: 12px;
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #991b1b;
  font-size: 12.5px;
  line-height: 1.4;
  display: none;
}

.voll-error.is-visible {
  display: block;
}

/* Transcript */
.voll-transcript {
  flex: 1;
  min-height: 150px;
  max-height: 230px;
  overflow-y: auto;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: var(--voll-surface);
}

.voll-empty {
  margin: auto 0;
  text-align: center;
  padding: 18px 10px;
  color: var(--voll-text-muted);
  font-size: 13px;
  line-height: 1.5;
}

.voll-empty strong {
  display: block;
  color: var(--voll-text);
  font-size: 13.5px;
  margin-bottom: 4px;
}

.voll-msg {
  max-width: 86%;
  padding: 9px 12px;
  border-radius: 14px;
  font-size: 13px;
  line-height: 1.45;
  word-wrap: break-word;
}

.voll-msg.assistant {
  align-self: flex-start;
  background: var(--voll-surface-muted);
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
  margin-bottom: 3px;
}

/* Controls Footer */
.voll-footer {
  padding: 12px 16px 14px;
  background: var(--voll-surface-muted);
  border-top: 1px solid var(--voll-border);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.voll-call-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.voll-btn-primary {
  flex: 1;
  height: 44px;
  border: none;
  border-radius: 12px;
  background: var(--voll-accent);
  color: #ffffff;
  font-family: var(--voll-font);
  font-size: 14px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
  transition: background-color 150ms ease, transform 120ms ease;
}

.voll-btn-primary:hover:not(:disabled) {
  background: var(--voll-accent-hover);
}

.voll-btn-primary:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.voll-btn-secondary {
  height: 42px;
  padding: 0 14px;
  border: 1px solid var(--voll-border);
  border-radius: 12px;
  background: #ffffff;
  color: var(--voll-text);
  font-family: var(--voll-font);
  font-size: 13px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: pointer;
  transition: background-color 140ms ease, border-color 140ms ease;
}

.voll-btn-secondary:hover {
  background: #f1f5f9;
}

.voll-btn-secondary.is-muted {
  background: #fef2f2;
  border-color: #fecaca;
  color: var(--voll-danger);
}

.voll-btn-danger {
  flex: 1;
  height: 42px;
  border: none;
  border-radius: 12px;
  background: var(--voll-danger);
  color: #ffffff;
  font-family: var(--voll-font);
  font-size: 13.5px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  cursor: pointer;
  transition: background-color 150ms ease;
}

.voll-btn-danger:hover {
  background: var(--voll-danger-hover);
}

.voll-text-form {
  display: none;
  align-items: center;
  gap: 6px;
}

.voll-text-form.is-visible {
  display: flex;
}

.voll-text-input {
  flex: 1;
  height: 36px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid var(--voll-border);
  background: #ffffff;
  color: var(--voll-text);
  font-family: var(--voll-font);
  font-size: 13px;
  outline: none;
  transition: border-color 140ms ease;
}

.voll-text-input:focus {
  border-color: var(--voll-accent);
}

.voll-send-btn {
  height: 36px;
  padding: 0 12px;
  border-radius: 10px;
  border: none;
  background: var(--voll-text);
  color: #ffffff;
  font-family: var(--voll-font);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

.voll-send-btn:hover {
  opacity: 0.9;
}

.voll-powered {
  text-align: center;
  font-size: 11px;
  color: var(--voll-text-muted);
}

@media (max-width: 480px) {
  :host {
    bottom: var(--voll-offset-bottom, 16px);
    right: var(--voll-offset-side, 12px);
  }
  :host([position="bottom-left"]) {
    left: var(--voll-offset-side, 12px);
  }
  .voll-panel {
    width: calc(100vw - 24px);
  }
}
`;
