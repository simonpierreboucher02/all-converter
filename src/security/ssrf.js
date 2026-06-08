import dns from 'node:dns/promises';
import net from 'node:net';

/**
 * Returns true when an IP address belongs to a private, loopback, link-local,
 * unique-local, or cloud-metadata range that must never be reachable through
 * the URL-import feature.
 */
export function isBlockedIp(ip) {
  if (!ip) return true;
  // Normalize IPv4-mapped IPv6 (::ffff:127.0.0.1)
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (mapped) ip = mapped[1];

  if (net.isIPv4(ip)) return isBlockedIp4(ip);
  if (net.isIPv6(ip)) return isBlockedIp6(ip);
  return true;
}

function isBlockedIp4(ip) {
  const p = ip.split('.').map(Number);
  if (p.length !== 4 || p.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
  const [a, b] = p;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // private
  if (a === 127) return true; // loopback
  if (a === 169 && b === 254) return true; // link-local + 169.254.169.254 metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // private
  if (a === 192 && b === 168) return true; // private
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64/10
  if (a === 192 && b === 0 && p[2] === 0) return true; // 192.0.0.0/24
  if (a >= 224) return true; // multicast + reserved
  return false;
}

function isBlockedIp6(ip) {
  const low = ip.toLowerCase();
  if (low === '::1' || low === '::') return true; // loopback / unspecified
  if (low.startsWith('fe80')) return true; // link-local
  if (low.startsWith('fc') || low.startsWith('fd')) return true; // unique-local
  if (low.startsWith('ff')) return true; // multicast
  if (low.startsWith('::ffff:')) return true; // mapped (handled above, defensive)
  if (low.startsWith('fec0')) return true; // deprecated site-local
  return false;
}

/**
 * Validate a user-supplied URL and resolve it to a safe IP. Throws a clean
 * Error (with .userMessage) when the URL is unsafe.
 */
export async function assertSafeUrl(rawUrl) {
  let u;
  try {
    u = new URL(rawUrl);
  } catch {
    throw safeErr('INVALID_URL', 'The URL is not valid.');
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') {
    throw safeErr('BAD_PROTOCOL', 'Only http:// and https:// URLs are allowed.');
  }
  const host = u.hostname.replace(/^\[|\]$/g, '');

  // Direct IP literal in the URL.
  if (net.isIP(host)) {
    if (isBlockedIp(host)) {
      throw safeErr('BLOCKED_NETWORK', 'This URL points to a private or blocked network.');
    }
    return { url: u, host, ip: host };
  }

  // Block obvious local hostnames before DNS.
  const lower = host.toLowerCase();
  if (lower === 'localhost' || lower.endsWith('.localhost') || lower.endsWith('.local') || lower.endsWith('.internal')) {
    throw safeErr('BLOCKED_NETWORK', 'This URL points to a private or blocked network.');
  }

  let addrs;
  try {
    addrs = await dns.lookup(host, { all: true });
  } catch {
    throw safeErr('DNS_FAIL', 'The URL could not be reached.');
  }
  if (!addrs.length) throw safeErr('DNS_FAIL', 'The URL could not be reached.');
  for (const a of addrs) {
    if (isBlockedIp(a.address)) {
      throw safeErr('BLOCKED_NETWORK', 'This URL points to a private or blocked network.');
    }
  }
  return { url: u, host, ip: addrs[0].address };
}

function safeErr(code, userMessage) {
  const e = new Error(userMessage);
  e.code = code;
  e.userMessage = userMessage;
  e.status = 400;
  return e;
}
