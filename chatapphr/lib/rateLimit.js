const rateBuckets = new Map();

function cleanupOldEntries(bucket, now, windowMs) {
  while (bucket.length > 0 && now - bucket[0] > windowMs) {
    bucket.shift();
  }
}

export function checkRateLimit(key, limit = 30, windowMs = 60 * 60 * 1000) {
  const now = Date.now();
  const bucket = rateBuckets.get(key) || [];

  cleanupOldEntries(bucket, now, windowMs);

  if (bucket.length >= limit) {
    const retryAfter = Math.ceil((windowMs - (now - bucket[0])) / 1000);

    return {
      allowed: false,
      remaining: 0,
      retryAfter
    };
  }

  bucket.push(now);
  rateBuckets.set(key, bucket);

  return {
    allowed: true,
    remaining: Math.max(0, limit - bucket.length),
    retryAfter: 0
  };
}
