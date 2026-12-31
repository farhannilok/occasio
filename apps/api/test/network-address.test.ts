import { describe, expect, it } from "vitest";
import { networkAddress } from "@/login/network-address.js";

describe("networkAddress", () => {
  it.each([
    ["203.0.113.7", "203.0.113.7"],
    ["::ffff:203.0.113.7", "203.0.113.7"],
    ["2001:db8:1:2:aaaa:bbbb:cccc:dddd", "2001:db8:1:2"],
    ["2001:db8:1:2::1", "2001:db8:1:2"],
    ["2001:db8::1", "2001:db8:0:0"],
    ["::1", "0:0:0:0"],
  ])("treats %s as %s", (ip, network) => {
    expect(networkAddress(ip)).toBe(network);
  });
});
