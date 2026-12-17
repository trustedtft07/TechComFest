export type RateLimitBucket =
  | "authLogin"
  | "authLoginAccount"
  | "googleAuth"
  | "demoSwitch"
  | "upload"
  | "aidLookup"
  | "aidClaim"
  | "writeMutation";

interface BucketRule {
  limit: number;
  windowMs: number;
}

const BUCKET_RULES: Record<RateLimitBucket, BucketRule> = {
  authLogin: { limit: 10, windowMs: 15 * 60 * 1000 },
  authLoginAccount: { limit: 10, windowMs: 15 * 60 * 1000 },
  googleAuth: { limit: 20, windowMs: 10 * 60 * 1000 },
  demoSwitch: { limit: 40, windowMs: 60 * 1000 },
  upload: { limit: 25, windowMs: 10 * 60 * 1000 },
  aidLookup: { limit: 60, windowMs: 10 * 60 * 1000 },
  aidClaim: { limit: 20, windowMs: 10 * 60 * 1000 },
  writeMutation: { limit: 45, windowMs: 10 * 60 * 1000 },
};

const hitStore = new Map<string, number[]>();
const MAX_STORE_KEYS = 2_000;

export function getClientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  return "local";
}

function pruneStaleEntries(now: number, maxWindowMs: number): void {
  if (hitStore.size < MAX_STORE_KEYS) return;
  for (const [key, timestamps] of hitStore.entries()) {
    const recent = timestamps.filter((t) => now - t < maxWindowMs);
    if (recent.length === 0) hitStore.delete(key);
    else hitStore.set(key, recent);
  }
  while (hitStore.size >= MAX_STORE_KEYS) {
    const oldestKey = hitStore.keys().next().value;
    if (!oldestKey) break;
    hitStore.delete(oldestKey);
  }
}

export function checkRateLimit(
  key: string,
  bucket: RateLimitBucket,
  now = Date.now()
): { allowed: true; remaining: number } | { allowed: false; retryAfterSec: number } {
  const rule = BUCKET_RULES[bucket];
  pruneStaleEntries(now, rule.windowMs);

  const storeKey = `${bucket}:${key}`;
  const recent = (hitStore.get(storeKey) ?? []).filter((t) => now - t < rule.windowMs);

  if (recent.length >= rule.limit) {
    const oldest = recent[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + rule.windowMs - now) / 1000));
    hitStore.set(storeKey, recent);
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  hitStore.set(storeKey, recent);
  return { allowed: true, remaining: rule.limit - recent.length };
}

export function resetRateLimitStore(): void {
  hitStore.clear();
}
