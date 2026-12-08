# Does a site accept post-quantum key exchange?

The script behind the measurement in
[Did AI break encryption?](https://suleymankilinc.com/blog/did-ai-break-encryption)

## Run it

```sh
node pqc_check.mjs                  # the five hosts from the post
node pqc_check.mjs example.com      # your own site
```

It needs a Node.js built on OpenSSL 3.5 or newer. Check with `node -p process.versions.openssl`.
No packages to install.

## What it does

Each host gets two TLS handshakes:

1. offering only `X25519` (classical),
2. offering only `X25519MLKEM768` (hybrid: X25519 plus ML-KEM-768).

Because each handshake offers a single group, a successful second handshake means the server
accepted the hybrid. If the first works and the second fails, the server is reachable and it is
the hybrid it will not take.

## Result on 8 December 2026

Full output in [`results.txt`](results.txt).

| Host | X25519 | X25519MLKEM768 | Certificate key |
|---|---|---|---|
| suleymankilinc.com | accepted | accepted | EC P-256 |
| database.suleymankilinc.com | accepted | accepted | EC P-256 |
| cloudflare.com | accepted | accepted | EC P-256 |
| www.google.com | accepted | accepted | EC P-256 |
| github.com | accepted | **refused** | EC P-256 |

`github.com` doubles as the control: it shows the check can come out negative. The certificate
issuers in the output are public certificate authorities, so no local proxy or antivirus was
sitting in the middle of these connections.

## What this does not show

- It is one network on one day. Large sites answer from many servers, which can differ.
- Accepting the hybrid when it is the only choice is not the same as every visitor using it.
  That depends on the client.
- Only the key exchange is tested. All the certificates seen here still use classical signatures.
- It says nothing about SSH, email, APIs on other hostnames, or stored data.
