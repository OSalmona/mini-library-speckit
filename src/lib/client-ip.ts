import { isValidIP, normalizeIP } from "@better-auth/core/utils/ip";

/** The shared counter for attempts whose address can't be determined (T510-R7). */
export const UNKNOWN_IP = "unknown";

/**
 * Reads the address our proxy put in X-Forwarded-For. The proxy replaces the
 * header, so more than one address means it can't be trusted. IPv6 addresses
 * are grouped by /64 network.
 */
export function clientIp(forwardedFor: string | null): string {
  const address = forwardedFor?.trim() ?? "";
  return isValidIP(address) ? normalizeIP(address, { ipv6Subnet: 64 }) : UNKNOWN_IP;
}
