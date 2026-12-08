// The page policy Ekaya serves a Hosted App with, built the way Gateway builds it
// (ekaya-gateway handlers/hosted_app_csp.go, hostedAppCSP and validAppOrigin). The preview serves it so a page that
// works here works on Ekaya. tests/csp.test.mjs checks the directives against that file when a sibling checkout of
// ekaya-gateway is present. Replace this copy with Engine's published hosted-app-page-policy.json once it is live.

const MAX_ORIGINS = 64;
const HOSTNAME = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)*\.?$/;

/** Gateway's test for an external_hosts entry: a bare https origin, or http on localhost or a loopback address. */
export function validAppOrigin(origin) {
  if (typeof origin !== "string" || /[ \t\r\n;,'"\\*%?#]/.test(origin)) return false;
  const parts = /^([a-zA-Z][a-zA-Z0-9+.-]*):\/\/([^/@]+)$/.exec(origin);
  if (!parts) return false;
  const scheme = parts[1].toLowerCase();
  const authority = parts[2];
  if (authority.endsWith(":")) return false;
  const bracketed = /^\[([0-9a-fA-F:.]+)\](?::(\d+))?$/.exec(authority);
  const plain = bracketed ? null : /^([^:]+)(?::(\d+))?$/.exec(authority);
  if (!bracketed && !plain) return false;
  const host = bracketed ? bracketed[1] : plain[1];
  const port = bracketed ? bracketed[2] : plain[2];
  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  const isIp = bracketed || (ipv4 && ipv4.slice(1).every((n) => Number(n) <= 255));
  if (!isIp && !HOSTNAME.test(host)) return false;
  if (port !== undefined && !(Number(port) >= 1 && Number(port) <= 65535)) return false;
  const loopback = (ipv4 && ipv4[1] === "127") || (bracketed && host === "::1");
  return scheme === "https" || (scheme === "http" && (host.toLowerCase() === "localhost" || Boolean(loopback)));
}

/** The Content-Security-Policy for an app whose manifest declares these external_hosts. Invalid and repeated
    entries add nothing; more than 64 valid origins falls back to the policy with none, as Gateway does. */
export function csp(externalHosts = []) {
  const origins = [];
  for (const host of externalHosts) {
    if (!validAppOrigin(host) || origins.includes(host)) continue;
    if (origins.length === MAX_ORIGINS) return csp([]);
    origins.push(host);
  }
  const suffix = origins.length ? " " + origins.join(" ") : "";
  return "default-src 'self'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'; object-src 'none'; " +
    "script-src 'self' 'unsafe-inline'" + suffix + "; " +
    "style-src 'self' 'unsafe-inline'" + suffix + "; " +
    "img-src 'self' data: blob:" + suffix + "; " +
    "font-src 'self' data:" + suffix + "; " +
    "connect-src 'self'" + suffix + "; " +
    "media-src 'self'" + suffix + "; worker-src 'self' blob:";
}
