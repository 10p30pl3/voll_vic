export declare function isRedisConfigured(): boolean;
export declare function redisExec(commands: Array<Array<string | number>>): Promise<unknown[]>;
