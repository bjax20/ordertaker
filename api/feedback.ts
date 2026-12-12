// POST /api/feedback: the about page's form lands here, then it's emailed to the owner.
//
// Spam layers, in order (the cheap ones first, so junk never costs an email):
//   1. Shape: kind from the list, message 5–2000 characters, contact up to 120.
//   2. Honeypot: `website` is a hidden field people never see; bots fill it in. Dropped quietly.
//   3. Rate limit per IP: 3 messages per 10 minutes and 10 a day (kept in memory, so it's per server
//      instance: a speed bump, not a wall), and the same text twice in a row is dropped.
//   4. Cloudflare Turnstile: proves a real browser solved the check. Scripts calling this URL directly
//      have no valid token, so this is the real wall.
//   5. Only then: one email through Resend.
//
// Secrets live in Vercel's environment variables, never in the page:
//   TURNSTILE_SECRET   from Cloudflare Turnstile
//   RESEND_API_KEY     from Resend
//   FEEDBACK_TO        the inbox that receives it (never sent to the browser)

export const KINDS = ['bug', 'idea', 'something else'] as const
export const MIN_LENGTH = 5
export const MAX_LENGTH = 2000
const SHORT_WINDOW_MS = 10 * 60 * 1000
const SHORT_LIMIT = 3
const DAY_MS = 24 * 60 * 60 * 1000
const DAY_LIMIT = 10

export interface Env {
  TURNSTILE_SECRET?: string
  RESEND_API_KEY?: string
  FEEDBACK_TO?: string
}

export interface Deps {
  fetch: typeof fetch
  now: () => number
}

type Body = { kind?: unknown; message?: unknown; contact?: unknown; website?: unknown; token?: unknown }

/** Per-IP send times and last message, for this server instance. */
const seen = new Map<string, { times: number[]; last: string }>()
export const resetRateLimits = () => seen.clear()

const json = (status: number, body: object) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

export function clientIp(request: Request): string {
  return request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown'
}

export async function handleFeedback(request: Request, env: Env, deps: Deps): Promise<Response> {
  if (request.method !== 'POST') return json(405, { ok: false, reason: 'method' })
  if (!env.TURNSTILE_SECRET || !env.RESEND_API_KEY || !env.FEEDBACK_TO) return json(503, { ok: false, reason: 'not-set-up' })

  let body: Body
  try {
    body = (await request.json()) as Body
  } catch {
    return json(400, { ok: false, reason: 'shape' })
  }

  // 1. Shape
  const kind = KINDS.find((k) => k === body.kind)
  const message = typeof body.message === 'string' ? body.message.trim() : ''
  const contact = typeof body.contact === 'string' ? body.contact.trim() : ''
  const token = typeof body.token === 'string' ? body.token : ''
  if (!kind || message.length < MIN_LENGTH || message.length > MAX_LENGTH || contact.length > 120 || !token) {
    return json(400, { ok: false, reason: 'shape' })
  }

  // 2. Honeypot: pretend it worked, so the bot moves on.
  if (typeof body.website === 'string' && body.website !== '') return json(200, { ok: true })

  // 3. Rate limit and repeats
  const ip = clientIp(request)
  const now = deps.now()
  const entry = seen.get(ip) ?? { times: [], last: '' }
  entry.times = entry.times.filter((t) => now - t < DAY_MS)
  const recent = entry.times.filter((t) => now - t < SHORT_WINDOW_MS).length
  if (recent >= SHORT_LIMIT || entry.times.length >= DAY_LIMIT) return json(429, { ok: false, reason: 'too-many' })
  if (entry.last === message) return json(200, { ok: true })

  // 4. Turnstile
  const check = await deps
    .fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: token, remoteip: ip }),
    })
    .then((r) => r.json() as Promise<{ success?: boolean }>)
    .catch(() => ({ success: false }))
  if (!check.success) return json(403, { ok: false, reason: 'check' })

  // 5. Email
  const sent = await deps
    .fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.RESEND_API_KEY}` },
      body: JSON.stringify({
        from: 'ordertaker feedback <onboarding@resend.dev>',
        to: [env.FEEDBACK_TO],
        subject: `ordertaker: ${kind}`,
        text: [message, '', `reply to: ${contact || '(none)'}`, `device: ${request.headers.get('user-agent') ?? '?'}`].join('\n'),
      }),
    })
    .then((r) => r.ok)
    .catch(() => false)
  if (!sent) return json(502, { ok: false, reason: 'send' })

  entry.times.push(now)
  entry.last = message
  seen.set(ip, entry)
  return json(200, { ok: true })
}

export function POST(request: Request): Promise<Response> {
  return handleFeedback(request, process.env, { fetch, now: Date.now })
}
