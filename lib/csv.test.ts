import { expect, it } from "vitest";
import { toCsv } from "./csv";

it("keeps a loss a number and turns a pasted formula into text", () => {
  expect(toCsv(["pnl", "note"], [[-185.5, "=HYPERLINK(1)"], [null, 'a, "b"\nc']])).toBe(
    '\uFEFFpnl,note\r\n-185.5,\'=HYPERLINK(1)\r\n,"a, ""b""\nc"'
  );
});
