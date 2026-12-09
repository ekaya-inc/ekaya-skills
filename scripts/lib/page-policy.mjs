import { readFileSync } from "node:fs";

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

/** Build the preview's Content-Security-Policy from Engine's published page policy. */
export function buildPagePolicy({ format_version, directives, external_hosts }) {
  if (format_version !== 1) throw new Error(`Unsupported page policy format_version: ${format_version}`);
  for (const flag of [
    "origins_only", "https", "http_only_on_loopback", "invalid_entries_contribute_nothing", "repeats_do_not_count",
  ]) {
    if (external_hosts?.[flag] !== true) throw new Error(`Unsupported page policy rule: external_hosts.${flag}`);
  }
  const maxOrigins = external_hosts.max_unique_origins;
  if (!Number.isSafeInteger(maxOrigins) || maxOrigins < 0) {
    throw new Error("Invalid page policy external_hosts.max_unique_origins");
  }

  if (!Array.isArray(directives) || directives.length === 0) {
    throw new Error("Invalid page policy directives: expected a non-empty array");
  }
  for (const [index, directive] of directives.entries()) {
    const { name, fixed_sources, external_hosts: includeOrigins } = directive ?? {};
    if (typeof name !== "string" || name.length === 0) {
      throw new Error(`Invalid page policy directives[${index}].name`);
    }
    if (!Array.isArray(fixed_sources) || Array.from(fixed_sources).some((source) => typeof source !== "string" || source.length === 0)) {
      throw new Error(`Invalid page policy directives[${index}].fixed_sources`);
    }
    if (typeof includeOrigins !== "boolean") throw new Error(`Invalid page policy directive ${name}.external_hosts`);
  }

  const build = (origins) => directives.map(({ name, fixed_sources, external_hosts: includeOrigins }) =>
    [name, ...fixed_sources, ...(includeOrigins ? origins : [])].join(" ")).join("; ");
  const withoutOrigins = build([]);

  return (declared = []) => {
    if (!Array.isArray(declared) || declared.some((host) => typeof host !== "string")) return withoutOrigins;
    const origins = new Set();
    for (const host of declared) {
      if (!validAppOrigin(host)) continue;
      origins.add(host);
      if (origins.size > maxOrigins) return withoutOrigins;
    }
    return origins.size ? build(origins) : withoutOrigins;
  };
}

const published = new URL("../../vendor/ekaya-recipes/v1/hosted-app-page-policy.json", import.meta.url);
export const csp = buildPagePolicy(JSON.parse(readFileSync(published)));
