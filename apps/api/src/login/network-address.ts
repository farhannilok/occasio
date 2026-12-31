import { isIPv4 } from "node:net";

const IPV6_GROUPS = 8;
const NETWORK_GROUPS = 4;

/**
 * One home or phone usually receives a whole block of IPv6 addresses (a "/64") and can
 * switch between them freely, so the block counts as a single connection.
 */
export function networkAddress(ip: string): string {
  // Servers often write IPv4 as "::ffff:203.0.113.7". Left alone, every IPv4
  // visitor would look like the same block.
  const address = ip.replace(/^::ffff:/i, "");
  if (isIPv4(address)) return address;

  const [start = "", end = ""] = address.split("::");
  const startGroups = start.split(":").filter(Boolean);
  const endGroups = end.split(":").filter(Boolean);
  const hiddenZeros = Array(Math.max(0, IPV6_GROUPS - startGroups.length - endGroups.length));
  return [...startGroups, ...hiddenZeros.fill("0"), ...endGroups]
    .slice(0, NETWORK_GROUPS)
    .join(":");
}
