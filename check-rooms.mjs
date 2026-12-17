// Run with Node 22+ while wrangler dev is listening on localhost.
import { strict as assert } from 'node:assert'

// Use the same Origin as the game when testing a local worker.
import { createRequire } from 'node:module'
const WebSocket = createRequire(import.meta.url)('ws')
const origin = 'https://tobiaskleinevent-hub.github.io'
function open(role) {
  const socket = new WebSocket('ws://127.0.0.1:8787/v21/'+role+'/ABCDEF',{origin})
  socket.next = () => new Promise(resolve => socket.once('message', data=>resolve(data.toString())))
  return socket
}
const host = open('host')
assert.equal(await host.next(),'waiting')
assert.equal(await open('host').next(),'collision')
const ready = host.next()
const guest = open('join')
assert.equal(await guest.next(),'ready')
assert.equal(await ready,'ready')
assert.equal(await open('join').next(),'full')
const potion = host.next()
guest.send('{"drink":1}')
assert.equal(await potion,'{"drink":1}')
const closed = new Promise(resolve=>host.once('close',resolve))
guest.close()
await closed
assert.equal(await open('join').next(),'missing')
console.log('Room lifecycle OK')
