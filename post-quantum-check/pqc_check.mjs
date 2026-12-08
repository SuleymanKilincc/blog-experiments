// Does a web server accept the post-quantum hybrid key exchange X25519MLKEM768?
//
// Usage:  node pqc_check.mjs [host ...]
// Needs a Node.js built on OpenSSL 3.5 or newer (check: node -p process.versions.openssl).
//
// Each host gets two handshakes. The first offers only the classical group X25519, the second
// offers only the hybrid group. If the first works and the second fails, the server is
// reachable and it is the hybrid group it will not take.

import tls from 'node:tls'

const DEFAULT_HOSTS = [
  'suleymankilinc.com',
  'database.suleymankilinc.com',
  'cloudflare.com',
  'www.google.com',
  'github.com',
]

const hosts = process.argv.length > 2 ? process.argv.slice(2) : DEFAULT_HOSTS

function handshake(host, group) {
  return new Promise((resolve) => {
    const socket = tls.connect({ host, port: 443, servername: host, ecdhCurve: group })
    const done = (result) => {
      socket.destroy()
      resolve(result)
    }
    socket.setTimeout(10000, () => done({ ok: false, why: 'timeout' }))
    socket.once('secureConnect', () => {
      const cert = socket.getPeerX509Certificate()
      const key = cert.publicKey
      done({
        ok: true,
        protocol: socket.getProtocol(),
        certKey: [key.asymmetricKeyType, key.asymmetricKeyDetails?.namedCurve ?? key.asymmetricKeyDetails?.modulusLength].join(' '),
        issuer: cert.issuer.split('\n').find((line) => line.startsWith('O='))?.slice(2) ?? '?',
      })
    })
    socket.once('error', (error) => done({ ok: false, why: error.code ?? error.message }))
  })
}

console.log(`${new Date().toISOString()}  node ${process.version}  openssl ${process.versions.openssl}`)

for (const host of hosts) {
  const classical = await handshake(host, 'X25519')
  const hybrid = await handshake(host, 'X25519MLKEM768')
  const show = (r) => (r.ok ? `accepted (${r.protocol})` : `refused: ${r.why}`)
  const seen = classical.ok ? classical : hybrid
  console.log(`\n${host}`)
  console.log(`  X25519 only          ${show(classical)}`)
  console.log(`  X25519MLKEM768 only  ${show(hybrid)}`)
  if (seen.ok) console.log(`  certificate key      ${seen.certKey}, issued by ${seen.issuer}`)
}
