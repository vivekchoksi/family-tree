export interface Env {
  DB: D1Database
  FAMILY_PASSWORD: string
}

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers },
  })

export const error = (status: number, message: string) => json({ error: message }, status)

/** Reads a JSON object body, or returns null if it is missing, too large or malformed. */
export async function readBody(request: Request, maxChars = 1_100_000) {
  const raw = await request.text()
  if (raw.length > maxChars) return null
  try {
    const value: unknown = JSON.parse(raw)
    return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : null
  } catch {
    return null
  }
}
