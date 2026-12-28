import { expect, test } from "vitest";
import { clientIp } from "@/lib/client-ip";

test.each([
  ["203.0.113.7", "203.0.113.7"],
  [" 203.0.113.7 ", "203.0.113.7"],
  ["::ffff:203.0.113.7", "203.0.113.7"],
])("reads %j", (header, ip) => {
  expect(clientIp(header)).toBe(ip);
});

test("counts IPv6 addresses by /64 network", () => {
  expect(clientIp("2001:db8:1:2:3:4:5:6")).toBe(clientIp("2001:DB8:1:2::9"));
  expect(clientIp("2001:db8:1:2::1")).not.toBe(clientIp("2001:db8:1:3::1"));
});

test.each([null, "", "nonsense", "203.0.113.7, 198.51.100.1", "203.0.113.7:80", "999.1.1.1"])(
  "uses the shared counter for %j",
  (header) => {
    expect(clientIp(header)).toBe("unknown");
  },
);
