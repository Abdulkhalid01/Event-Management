import env from '../config/env.js';

export function getAuthCookieOptions(maxAgeMs) {
  return {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
    ...(maxAgeMs ? { maxAge: maxAgeMs } : {}),
  };
}

export function getClearCookieOptions() {
  return getAuthCookieOptions();
}
