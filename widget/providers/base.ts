import type { WidgetConfig } from '../types.js';

export async function waitForIceGathering(
  pc: RTCPeerConnection,
  timeoutMs = 2500
): Promise<void> {
  if (pc.iceGatheringState === 'complete') {
    return;
  }
  await new Promise<void>((resolve) => {
    let settled = false;
    let candidateDebounce: ReturnType<typeof setTimeout> | undefined;

    const done = () => {
      if (settled) return;
      settled = true;
      clearTimeout(hardTimeout);
      if (candidateDebounce) clearTimeout(candidateDebounce);
      pc.removeEventListener('icegatheringstatechange', onStateChange);
      pc.removeEventListener('icecandidate', onCandidate);
      resolve();
    };

    const onStateChange = () => {
      if (pc.iceGatheringState === 'complete') {
        done();
      }
    };

    const onCandidate = (event: RTCPeerConnectionIceEvent) => {
      if (!event.candidate) {
        done();
        return;
      }
      if (candidateDebounce) clearTimeout(candidateDebounce);
      candidateDebounce = setTimeout(done, 450);
    };

    const hardTimeout = setTimeout(done, timeoutMs);
    pc.addEventListener('icegatheringstatechange', onStateChange);
    pc.addEventListener('icecandidate', onCandidate);
  });
}

export class AudioLevelMonitor {
  private audioCtx: AudioContext | null = null;
  private rafId: number | null = null;
  private inputAnalyser: AnalyserNode | null = null;
  private outputAnalyser: AnalyserNode | null = null;
  private dataBuffer = new Uint8Array(128);
  private onLevel: (level: number, source: 'input' | 'output') => void;

  constructor(onLevel: (level: number, source: 'input' | 'output') => void) {
    this.onLevel = onLevel;
  }

  private ensureContext(): AudioContext | null {
    if (this.audioCtx) return this.audioCtx;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    this.audioCtx = new AudioCtx();
    return this.audioCtx;
  }

  attachInput(stream: MediaStream): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.78;
      source.connect(analyser);
      this.inputAnalyser = analyser;
      this.startLoop();
    } catch {
      // Ignore audio context restrictions
    }
  }

  attachOutput(stream: MediaStream): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.78;
      source.connect(analyser);
      this.outputAnalyser = analyser;
      this.startLoop();
    } catch {
      // Ignore audio context restrictions
    }
  }

  private readRms(analyser: AnalyserNode | null): number {
    if (!analyser) return 0;
    analyser.getByteTimeDomainData(this.dataBuffer);
    let sum = 0;
    for (let i = 0; i < this.dataBuffer.length; i += 1) {
      const centered = (this.dataBuffer[i] - 128) / 128;
      sum += centered * centered;
    }
    const rms = Math.sqrt(sum / this.dataBuffer.length);
    return Math.min(1, rms * 3.4);
  }

  private startLoop(): void {
    if (this.rafId !== null) return;
    const tick = () => {
      const outLevel = this.readRms(this.outputAnalyser);
      const inLevel = this.readRms(this.inputAnalyser);
      if (outLevel > 0.04) {
        this.onLevel(outLevel, 'output');
      } else {
        this.onLevel(inLevel, 'input');
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.inputAnalyser = null;
    this.outputAnalyser = null;
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
  }
}

export function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/** Erro ao pedir token ao backend, com o código devolvido (ex.: LIMIT_REACHED). */
export class TokenRequestError extends Error {
  readonly code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.name = 'TokenRequestError';
    this.code = code;
  }
}

export function errorCodeOf(err: unknown): string | undefined {
  return err instanceof TokenRequestError ? err.code : undefined;
}

/** Headers enviados ao pedir token: admin (teste interno), visitante e captcha. */
export function tokenRequestHeaders(config: WidgetConfig): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (config.adminPassword) headers['X-Admin-Password'] = config.adminPassword;
  if (config.visitorId) headers['X-Visitor-Id'] = config.visitorId;
  if (config.turnstileToken) headers['X-Turnstile-Token'] = config.turnstileToken;
  return headers;
}
