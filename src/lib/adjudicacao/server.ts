import { createHash, randomInt } from 'crypto'
import type { NextRequest } from 'next/server'

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // sem 0/O/1/I

export function generateCode(length = 8) {
  let s = ''
  for (let i = 0; i < length; i++) s += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]
  return s
}

export function sha256(text: string) {
  return createHash('sha256').update(text, 'utf8').digest('hex')
}

export function clientIp(req: NextRequest) {
  const fwd = req.headers.get('x-forwarded-for')
  return (fwd?.split(',')[0] || req.headers.get('x-real-ip') || '').trim() || 'desconhecido'
}

/** Aviso por Telegram. Só envia se TELEGRAM_BOT_TOKEN e TELEGRAM_CHAT_ID estiverem definidos; nunca falha o pedido. */
export async function notifyTelegram(text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN
  const chatId = process.env.TELEGRAM_CHAT_ID
  if (!token || !chatId) return
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(4000),
    })
  } catch (err) {
    console.error('[TELEGRAM]', err)
  }
}
