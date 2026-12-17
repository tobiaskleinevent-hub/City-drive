import { DurableObject } from 'cloudflare:workers'

const game = 'https://tobiaskleinevent-hub.github.io'
export default {
  fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/') {
      return Response.redirect(game + '/City-drive/?v=server21&duo=' + encodeURIComponent(url.hostname) + '#0', 302)
    }
    const match = /^\/v21\/(host|join)\/([A-HJ-NP-Z2-9]{6})$/.exec(url.pathname)
    if (!match || request.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
      return new Response('Unknown game route', {status:404})
    if (request.headers.get('Origin') !== game) return new Response('Forbidden', {status:403})
    return env.ROOMS.getByName(match[2]).fetch(request)
  }
}

// One ephemeral pair per code. The host simulates combat.
export class Room extends DurableObject {
  players = new Set()
  fetch(request) {
    const host = new URL(request.url).pathname.startsWith('/v21/host/')
    const [client, socket] = Object.values(new WebSocketPair())
    socket.accept()
    const response = new Response(null, {status:101, webSocket:client})
    if (host ? this.players.size : this.players.size !== 1) {
      socket.send(host ? 'collision' : this.players.size ? 'full' : 'missing')
      socket.close(1000)
      return response
    }
    this.players.add(socket)
    const close = () => {
      if (!this.players.has(socket)) return
      clearTimeout(this.expiry)
      for (const peer of this.players) {
        try { peer.close(1000) } catch {}
      }
      this.players.clear()
    }
    socket.addEventListener('close', close)
    socket.addEventListener('error', close)
    let count = 0, start = Date.now()
    socket.addEventListener('message', ({data}) => {
      if (!this.players.has(socket)) return
      if (Date.now() - start >= 1000) { count = 0; start = Date.now() }
      if (++count > 50 || typeof data !== 'string' || data.length > 12000 || this.players.size !== 2) return close()
      try {
        const m = JSON.parse(data)
        if (m.bye === true) return close()
        const potion = !host && (m.drink === 0 || m.drink === 1)
        if (!potion && (!Array.isArray(m.p) || m.p.length !== 9 || !m.p.every(Number.isFinite) ||
            typeof m.shop !== 'boolean' || (m.arena !== null && (host ? !Array.isArray(m.arena?.foes) : m.arena !== true)))) return close()
        const packet = JSON.stringify(potion ? {drink:m.drink} : {p:m.p,shop:m.shop,arena:m.arena})
        for (const peer of this.players) if (peer !== socket) peer.send(packet)
      } catch { close() }
    })
    if (host) {
      this.expiry = setTimeout(close, 600000)
      socket.send('waiting')
    } else {
      clearTimeout(this.expiry)
      for (const peer of this.players) peer.send('ready')
    }
    return response
  }
}
