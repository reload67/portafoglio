// Contatore visite: POST aggiunge una visita, GET legge soltanto il totale.
const { Redis } = require('@upstash/redis');

const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;
const CHIAVE = 'visite';

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!redis) return res.status(503).json({ errore: 'contatore non configurato' });
  try {
    if (req.method === 'POST') return res.status(200).json({ visite: await redis.incr(CHIAVE) });
    if (req.method === 'GET') return res.status(200).json({ visite: Number(await redis.get(CHIAVE)) || 0 });
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ errore: 'metodo non consentito' });
  } catch (e) {
    return res.status(502).json({ errore: 'contatore non raggiungibile' });
  }
};
