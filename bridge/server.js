#!/usr/bin/env node
/**
 * MIKHMON Mobile — Zero-Dependency RouterOS v6 Binary API HTTP Bridge
 *
 * Allows MIKHMON Mobile (running in Expo Go / iOS / Android) to communicate with
 * older MikroTik RouterOS v6 routers over binary TCP API (port 8728 / 8729).
 *
 * Usage:
 *   node bridge/server.js [port]
 *   Default port: 8788
 */

const http = require('http');
const net = require('net');
const crypto = require('crypto');

const PORT = parseInt(process.argv[2] || process.env.PORT || '8788', 10);

function encodeLength(len) {
  if (len < 0x80) return Buffer.from([len]);
  if (len < 0x4000) return Buffer.from([(len >> 8) | 0x80, len & 0xff]);
  if (len < 0x200000) return Buffer.from([(len >> 16) | 0xc0, (len >> 8) & 0xff, len & 0xff]);
  if (len < 0x10000000) {
    return Buffer.from([(len >> 24) | 0xe0, (len >> 16) & 0xff, (len >> 8) & 0xff, len & 0xff]);
  }
  return Buffer.from([0xf0, (len >> 24) & 0xff, (len >> 16) & 0xff, (len >> 8) & 0xff, len & 0xff]);
}

function encodeWord(word) {
  const buf = Buffer.from(word, 'utf8');
  return Buffer.concat([encodeLength(buf.length), buf]);
}

function encodeSentence(words) {
  return Buffer.concat([...words.map(encodeWord), Buffer.from([0])]);
}

function decodeWords(buffer) {
  const words = [];
  let offset = 0;
  while (offset < buffer.length) {
    let b = buffer[offset++];
    let len = 0;
    if ((b & 0x80) === 0) {
      len = b;
    } else if ((b & 0xc0) === 0x80) {
      if (offset >= buffer.length) return { words, remaining: buffer.slice(offset - 1) };
      len = ((b & 0x3f) << 8) + buffer[offset++];
    } else if ((b & 0xe0) === 0xc0) {
      if (offset + 1 >= buffer.length) return { words, remaining: buffer.slice(offset - 1) };
      len = ((b & 0x1f) << 16) + (buffer[offset++] << 8) + buffer[offset++];
    } else if ((b & 0xf0) === 0xe0) {
      if (offset + 2 >= buffer.length) return { words, remaining: buffer.slice(offset - 1) };
      len = ((b & 0x0f) << 24) + (buffer[offset++] << 16) + (buffer[offset++] << 8) + buffer[offset++];
    } else {
      if (offset + 3 >= buffer.length) return { words, remaining: buffer.slice(offset - 1) };
      len = (buffer[offset++] << 24) + (buffer[offset++] << 16) + (buffer[offset++] << 8) + buffer[offset++];
    }

    if (offset + len > buffer.length) {
      return { words, remaining: buffer };
    }
    words.push(buffer.slice(offset, offset + len).toString('utf8'));
    offset += len;
  }
  return { words, remaining: Buffer.alloc(0) };
}

function parseSentences(words) {
  const results = [];
  let current = null;
  let trap = null;
  for (const w of words) {
    if (w === '!re') {
      current = {};
      results.push(current);
    } else if (w === '!trap' || w === '!fatal') {
      trap = {};
      current = trap;
    } else if (w === '!done') {
      current = null;
    } else if (w.startsWith('=') && current) {
      const idx = w.indexOf('=', 1);
      if (idx > 0) {
        current[w.slice(1, idx)] = w.slice(idx + 1);
      }
    }
  }
  return { results, trap };
}

function runRouterOSCommand({ host, port, username, password, command, params }) {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host, port: port || 8728, timeout: 6000 });
    let phase = 'login';
    let buffer = Buffer.alloc(0);
    let collectedWords = [];

    const finish = (err, data) => {
      socket.destroy();
      if (err) reject(err);
      else resolve(data);
    };

    socket.on('timeout', () => finish(new Error('RouterOS TCP timeout')));
    socket.on('error', (err) => finish(err));

    socket.on('connect', () => {
      socket.write(encodeSentence(['/login', `=name=${username}`, `=password=${password}`]));
    });

    socket.on('data', (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      const { words, remaining } = decodeWords(buffer);
      buffer = remaining;
      collectedWords.push(...words);

      if (!collectedWords.includes('!done') && !collectedWords.includes('!fatal')) {
        return;
      }

      if (phase === 'login') {
        const retWord = collectedWords.find((w) => w.startsWith('=ret='));
        if (retWord) {
          // Pre-v6.43 challenge login
          const challenge = Buffer.from(retWord.slice(5), 'hex');
          const md5 = crypto
            .createHash('md5')
            .update(Buffer.concat([Buffer.from([0]), Buffer.from(password, 'utf8'), challenge]))
            .digest('hex');
          collectedWords = [];
          phase = 'login-challenge';
          socket.write(encodeSentence(['/login', `=name=${username}`, `=response=00${md5}`]));
          return;
        }
        if (collectedWords.includes('!trap')) {
          return finish(new Error('Authentication failed'));
        }
        // Logged in! Send command
        collectedWords = [];
        phase = 'command';
        const cmdWords = [command];
        if (params && typeof params === 'object') {
          for (const [k, v] of Object.entries(params)) {
            if (k === '.query' && Array.isArray(v)) {
              for (const q of v) cmdWords.push(`?${q}`);
            } else {
              cmdWords.push(`=${k}=${v}`);
            }
          }
        }
        socket.write(encodeSentence(cmdWords));
        return;
      }

      if (phase === 'login-challenge') {
        if (collectedWords.includes('!trap')) {
          return finish(new Error('Authentication failed'));
        }
        collectedWords = [];
        phase = 'command';
        const cmdWords = [command];
        if (params && typeof params === 'object') {
          for (const [k, v] of Object.entries(params)) {
            if (k === '.query' && Array.isArray(v)) {
              for (const q of v) cmdWords.push(`?${q}`);
            } else {
              cmdWords.push(`=${k}=${v}`);
            }
          }
        }
        socket.write(encodeSentence(cmdWords));
        return;
      }

      if (phase === 'command') {
        const { results, trap } = parseSentences(collectedWords);
        if (trap) return finish(new Error(trap.message || 'RouterOS command error'));
        return finish(null, results);
      }
    });
  });
}

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, service: 'mikhmon-routeros-bridge' }));
    return;
  }

  if (req.method === 'POST' && req.url === '/api/comm') {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', async () => {
      try {
        const parsed = JSON.parse(body || '{}');
        const data = await runRouterOSCommand(parsed);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, data }));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
    });
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`MIKHMON RouterOS v6 Binary API Bridge running on http://0.0.0.0:${PORT}`);
});
