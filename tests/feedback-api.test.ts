// Lives outside api/: every file in api/ becomes a Vercel function.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { handleFeedback, resetRateLimits, type Deps } from '../api/feedback.ts'

const env = { TURNSTILE_SECRET: 's', RESEND_API_KEY: 'r', FEEDBACK_TO: 'me@example.com' }

function req(body: object, ip = '1.2.3.4') {
  return new Request('https://x/api/feedback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-real-ip': ip },
    body: JSON.stringify(body),
  })
}
const good = { kind: 'bug', message: 'the add button does nothing', contact: '', website: '', token: 't' }

function deps(turnstileOk = true, at = 0): Deps & { fetch: ReturnType<typeof vi.fn> } {
  const f = vi.fn(async (url: string) =>
    url.includes('turnstile')
      ? new Response(JSON.stringify({ success: turnstileOk }))
      : new Response(JSON.stringify({ id: 'e' }), { status: 200 }),
  )
  return { fetch: f as unknown as Deps['fetch'] & ReturnType<typeof vi.fn>, now: () => at }
}
const emails = (d: ReturnType<typeof deps>) => d.fetch.mock.calls.filter((call: unknown[]) => String(call[0]).includes('resend')).length

beforeEach(resetRateLimits)

describe('feedback', () => {
  it('emails a good message', async () => {
    const d = deps()
    const res = await handleFeedback(req(good), env, d)
    expect(res.status).toBe(200)
    expect(emails(d)).toBe(1)
  })

  it('rejects short, long or unknown-kind messages without checking anything', async () => {
    const d = deps()
    for (const bad of [{ ...good, message: 'hi' }, { ...good, message: 'x'.repeat(2001) }, { ...good, kind: 'spam' }, { ...good, token: '' }]) {
      expect((await handleFeedback(req(bad), env, d)).status).toBe(400)
    }
    expect(d.fetch).not.toHaveBeenCalled()
  })

  it('quietly drops a filled honeypot', async () => {
    const d = deps()
    const res = await handleFeedback(req({ ...good, website: 'http://spam' }), env, d)
    expect(res.status).toBe(200)
    expect(d.fetch).not.toHaveBeenCalled()
  })

  it('refuses when the bot check fails', async () => {
    const d = deps(false)
    expect((await handleFeedback(req(good), env, d)).status).toBe(403)
    expect(emails(d)).toBe(0)
  })

  it('drops the same message twice in a row', async () => {
    const d = deps()
    await handleFeedback(req(good), env, d)
    await handleFeedback(req(good), env, d)
    expect(emails(d)).toBe(1)
  })

  it('allows 3 per 10 minutes per person, then again later', async () => {
    let t = 0
    const d = { ...deps(), now: () => t }
    for (let i = 0; i < 3; i++) expect((await handleFeedback(req({ ...good, message: `message number ${i}` }), env, d)).status).toBe(200)
    expect((await handleFeedback(req({ ...good, message: 'one too many' }), env, d)).status).toBe(429)
    // Someone else isn't affected.
    expect((await handleFeedback(req({ ...good, message: 'other person' }, '5.6.7.8'), env, d)).status).toBe(200)
    t = 11 * 60 * 1000
    expect((await handleFeedback(req({ ...good, message: 'later on' }), env, d)).status).toBe(200)
  })

  it('caps a person at 10 a day', async () => {
    let t = 0
    const d = { ...deps(), now: () => t }
    for (let i = 0; i < 10; i++) {
      t = i * 11 * 60 * 1000
      expect((await handleFeedback(req({ ...good, message: `message number ${i}` }), env, d)).status).toBe(200)
    }
    t = 11 * 11 * 60 * 1000
    expect((await handleFeedback(req({ ...good, message: 'eleventh' }), env, d)).status).toBe(429)
  })

  it('says not set up when secrets are missing', async () => {
    expect((await handleFeedback(req(good), {}, deps())).status).toBe(503)
  })
})
