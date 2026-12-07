// Central Hackatime API client.
// Docs: https://hackatime.hackclub.com/api-docs
//
// Hackatime exposes two surfaces that this project uses:
// - /api/hackatime/v1/... : WakaTime-compatible endpoints, bound to the token owner.
// - /api/v1/...           : Hackatime's own endpoints, can read a username / Slack ID / user ID.
//
// Auth: the WakaTime-compatible endpoints only accept a User API key. An OAuth2
// access token is accepted on /api/v1/users/.../stats but not on summaries or
// statusbar, so an OAuth token is exchanged once for the user's API key.

const DEFAULT_BASE_URL = 'https://hackatime.hackclub.com';
const MAX_SUMMARY_DAYS = 365;
const API_KEY_CACHE_MS = 6 * 60 * 60 * 1000;

let cachedApiKey = '';
let cachedApiKeyExpiresAt = 0;
let pendingApiKey = null;

function baseUrl() {
  return (process.env.HACKATIME_API_URL || DEFAULT_BASE_URL).replace(/\/+$/, '');
}

function staticApiKey() {
  return process.env.HACKATIME_API_KEY || '';
}

function oauthToken() {
  return process.env.HACKATIME_OAUTH_TOKEN || '';
}

function isoDay(date) {
  return date.toISOString().slice(0, 10);
}

export function lastNDays(days) {
  const total = Math.max(1, Math.min(days, MAX_SUMMARY_DAYS));
  const end = new Date();
  const start = new Date();
  start.setUTCDate(start.getUTCDate() - (total - 1));
  return { start: isoDay(start), end: isoDay(end) };
}

async function requestJson(url, apiKey) {
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${apiKey}`
    }
  });

  let json = null;
  try {
    json = await res.json();
  } catch {
    // Some Hackatime errors are plain text; fall through to the status check.
  }

  if (!res.ok) {
    const error = new Error(json?.error || `Hackatime API error (${res.status})`);
    error.status = res.status;
    throw error;
  }
  return json;
}

function clearCachedApiKey() {
  cachedApiKey = '';
  cachedApiKeyExpiresAt = 0;
}

async function exchangeOAuthTokenForApiKey(token) {
  let json;
  try {
    json = await requestJson(`${baseUrl()}/api/v1/authenticated/api_keys`, token);
  } catch (err) {
    if (err.status === 401 || err.status === 403) {
      throw new Error('Hackatime OAuth token was rejected (needs a valid token with the "read" scope).');
    }
    throw err;
  }

  if (!json?.token) throw new Error('Hackatime OAuth token did not return an API key.');
  return json.token;
}

// Resolves the credential for one request:
// 1. explicit `api_key` query parameter
// 2. HACKATIME_API_KEY
// 3. HACKATIME_OAUTH_TOKEN (exchanged and cached for a few hours)
export async function resolveApiKey(apiKeyOverride) {
  if (apiKeyOverride) return apiKeyOverride;

  const apiKey = staticApiKey();
  if (apiKey) return apiKey;

  const token = oauthToken();
  if (!token) {
    throw new Error('Missing Hackatime credentials: set HACKATIME_API_KEY or HACKATIME_OAUTH_TOKEN.');
  }

  if (cachedApiKey && Date.now() < cachedApiKeyExpiresAt) return cachedApiKey;

  if (!pendingApiKey) {
    pendingApiKey = exchangeOAuthTokenForApiKey(token)
      .then((mintedKey) => {
        cachedApiKey = mintedKey;
        cachedApiKeyExpiresAt = Date.now() + API_KEY_CACHE_MS;
        return mintedKey;
      })
      .finally(() => {
        pendingApiKey = null;
      });
  }

  return pendingApiKey;
}

async function authedJson(url, apiKeyOverride) {
  const apiKey = await resolveApiKey(apiKeyOverride);

  try {
    return await requestJson(url, apiKey);
  } catch (err) {
    // A rotated API key invalidates the cached result of the OAuth exchange.
    const canRetry = err.status === 401 && !apiKeyOverride && !staticApiKey() && oauthToken();
    if (!canRetry) throw err;

    clearCachedApiKey();
    return requestJson(url, await resolveApiKey());
  }
}

// WakaTime-compatible daily summaries. The user is resolved from the API key,
// so the path segment stays "current".
export async function getSummaries({ apiKey, days = 7 }) {
  const { start, end } = lastNDays(days);
  const url = `${baseUrl()}/api/hackatime/v1/users/current/summaries?start=${start}&end=${end}`;
  return authedJson(url, apiKey);
}

// Hackatime stats for a user. `username` may be a username, Slack ID, numeric ID,
// or "my" (resolved from the credential). Omit `days` for all-time totals.
export async function getStats({ apiKey, username, days = null }) {
  const user = encodeURIComponent(username || 'my');
  const params = new URLSearchParams({ features: 'languages,projects' });

  if (days) {
    const { start, end } = lastNDays(days);
    params.set('start_date', `${start}T00:00:00Z`);
    params.set('end_date', `${end}T23:59:59Z`);
  }

  const json = await authedJson(`${baseUrl()}/api/v1/users/${user}/stats?${params.toString()}`, apiKey);
  if (!json?.data) throw new Error('No Hackatime stats available.');
  return json.data;
}

// Coding time logged so far today (WakaTime-compatible status bar endpoint).
export async function getTodaySeconds({ apiKey }) {
  const json = await authedJson(`${baseUrl()}/api/hackatime/v1/users/current/statusbar/today`, apiKey);
  const seconds = json?.data?.grand_total?.total_seconds;
  return Number.isFinite(seconds) ? seconds : 0;
}

// Hackatime does not expose WakaTime's "insights" endpoints, so daily totals,
// weekday averages and best day are derived from the daily summaries.
export function dailyTotals(summaries) {
  const byDate = {};
  for (const day of summaries?.data ?? []) {
    const date = day?.range?.date;
    const seconds = day?.grand_total?.total_seconds;
    if (date && Number.isFinite(seconds)) {
      byDate[date] = seconds;
    }
  }
  return byDate;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function weekdayAverages(byDate) {
  const totals = Array(7).fill(0);
  const counts = Array(7).fill(0);

  for (const [date, seconds] of Object.entries(byDate)) {
    const parsed = new Date(`${date}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime())) continue;
    const index = parsed.getUTCDay();
    totals[index] += seconds;
    counts[index] += 1;
  }

  return WEEKDAYS.map((name, index) => ({
    name,
    average: counts[index] > 0 ? Math.round(totals[index] / counts[index]) : 0
  }));
}

export function bestDay(byDate) {
  const entries = Object.entries(byDate);
  if (entries.length === 0) return null;

  const [date, seconds] = entries.reduce((best, entry) => (entry[1] > best[1] ? entry : best));
  return seconds > 0 ? { date, total_seconds: seconds } : null;
}

// WakaTime's summaries return an empty `languages` array per day, so the weekly
// language card needs one stats call per day.
export async function getDailyLanguages({ apiKey, username, days = 7 }) {
  const { start } = lastNDays(days);
  const startDate = new Date(`${start}T00:00:00Z`);
  const user = encodeURIComponent(username || 'my');

  const dates = Array.from({ length: Math.max(1, Math.min(days, MAX_SUMMARY_DAYS)) }, (_, index) => {
    const day = new Date(startDate);
    day.setUTCDate(startDate.getUTCDate() + index);
    return isoDay(day);
  });

  return Promise.all(
    dates.map(async (date) => {
      const params = new URLSearchParams({
        features: 'languages',
        start_date: `${date}T00:00:00Z`,
        end_date: `${date}T23:59:59Z`
      });
      const json = await authedJson(`${baseUrl()}/api/v1/users/${user}/stats?${params.toString()}`, apiKey);
      return {
        range: { date },
        languages: json?.data?.languages ?? []
      };
    })
  );
}
