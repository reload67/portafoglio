// Funzione Vercel: legge foto, nome, stato e attività Discord tramite un bot tuo.
// Variabili d'ambiente (Vercel > Settings > Environment Variables):
//   DISCORD_BOT_TOKEN  token del bot (segreto, mai nel codice)
//   DISCORD_USER_ID    ID del tuo account Discord
const API = process.env.DISCORD_API_BASE || 'https://discord.com/api/v10';
const GATEWAY = process.env.DISCORD_GATEWAY_URL || 'wss://gateway.discord.gg/?v=10&encoding=json';
const INTENTI = (1 << 0) | (1 << 8); // GUILDS + GUILD_PRESENCES
const ATTESA_MS = 6000;

async function leggiUtente(id, token) {
  const r = await fetch(API + '/users/' + id, { headers: { Authorization: 'Bot ' + token } });
  if (!r.ok) throw new Error('utente_non_trovato');
  return r.json();
}

// Si collega un attimo al gateway e aspetta che il server mandi gli stati dei membri.
function leggiPresenza(id, token) {
  return new Promise((resolve, reject) => {
    let finito = false;
    let ws;
    const chiudi = (esito, errore) => {
      if (finito) return;
      finito = true;
      clearTimeout(timer);
      try { ws.close(); } catch (e) { /* già chiuso */ }
      errore ? reject(errore) : resolve(esito);
    };
    // Dopo READY arrivano i GUILD_CREATE: se non c'è il tuo stato sei offline.
    let timer = setTimeout(() => chiudi(null, new Error('timeout_gateway')), ATTESA_MS);
    let pronto = false;
    try { ws = new WebSocket(GATEWAY); } catch (e) { return reject(e); }
    ws.onerror = () => chiudi(null, new Error('errore_gateway'));
    ws.onclose = (ev) => {
      if (ev && (ev.code === 4004 || ev.code === 4013 || ev.code === 4014)) chiudi(null, new Error('bot_non_autorizzato_' + ev.code));
      else chiudi(null);
    };
    ws.onmessage = (msg) => {
      const p = JSON.parse(msg.data);
      if (p.op === 10) {
        ws.send(JSON.stringify({ op: 2, d: { token, intents: INTENTI, properties: { os: 'linux', browser: 'portafoglio', device: 'portafoglio' } } }));
      } else if (p.op === 0 && p.t === 'READY') {
        pronto = true;
        // Se il bot non è in nessun server, non arriveranno GUILD_CREATE.
        clearTimeout(timer);
        timer = setTimeout(() => chiudi(null), 3500);
      } else if (p.op === 0 && p.t === 'GUILD_CREATE') {
        const trovata = (p.d.presences || []).find((x) => x.user && x.user.id === id);
        if (trovata) chiudi(trovata);
      }
    };
  });
}

function costruisci(utente, presenza) {
  const attivita = (presenza && presenza.activities) || [];
  const spotifyAtt = attivita.find((a) => a.name === 'Spotify' && a.type === 2);
  const dati = {
    discord_user: { id: utente.id, username: utente.username, global_name: utente.global_name || null, avatar: utente.avatar || null },
    discord_status: (presenza && presenza.status) || 'offline',
    activities: attivita,
    listening_to_spotify: Boolean(spotifyAtt),
    spotify: null
  };
  if (spotifyAtt) {
    const img = (spotifyAtt.assets && spotifyAtt.assets.large_image) || '';
    dati.spotify = {
      song: spotifyAtt.details || '',
      artist: (spotifyAtt.state || '').split(';').join(','),
      album_art_url: img.startsWith('spotify:') ? 'https://i.scdn.co/image/' + img.slice(8) : ''
    };
  }
  return dati;
}

module.exports = async (req, res) => {
  const token = process.env.DISCORD_BOT_TOKEN;
  const id = process.env.DISCORD_USER_ID;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (!token || !id) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(503).json({ success: false, error: 'bot_non_configurato' });
  }
  try {
    const [utente, presenza] = await Promise.all([leggiUtente(id, token), leggiPresenza(id, token)]);
    // Il gateway ammette circa 1000 collegamenti al giorno: la cache li tiene sotto controllo.
    res.setHeader('Cache-Control', 'public, s-maxage=90, stale-while-revalidate=300');
    return res.status(200).json({ success: true, data: costruisci(utente, presenza) });
  } catch (e) {
    res.setHeader('Cache-Control', 'public, s-maxage=15');
    return res.status(502).json({ success: false, error: String(e.message || e) });
  }
};
module.exports.costruisci = costruisci;
