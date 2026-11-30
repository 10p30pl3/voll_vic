import type { IncomingMessage, ServerResponse } from 'node:http';

export interface GuardConfig {
  maxCallSeconds: number;
  burstWindowSec: number;
  burstMax: number;
  visitorDailyMax: number;
  ipDailyMax: number;
  globalDailyMax: number;
  turnstileSecret: string;
  turnstileSiteKey: string;
}

export declare function getGuardConfig(): GuardConfig;
export declare function getClientIp(req: IncomingMessage): string;
export declare function guardTokenRequest(req: IncomingMessage, res: ServerResponse): Promise<boolean>;
