import { describe, expect, it } from "vitest";
import { OUDENAARDE_WERELD_PAD, oudenaardeWereldRewrites } from "./oudenaardeWereld";

describe("oudenaardeWereldRewrites", () => {
  it("stuurt het pad en alles eronder door naar het project van de wereld", () => {
    expect(oudenaardeWereldRewrites("https://oudenaarde-walk.vercel.app")).toEqual([
      {
        source: "/lowi/oudenaarde-1550/wereld",
        destination: "https://oudenaarde-walk.vercel.app/lowi/oudenaarde-1550/wereld/index.html",
      },
      {
        source: "/lowi/oudenaarde-1550/wereld/:pad*",
        destination: "https://oudenaarde-walk.vercel.app/lowi/oudenaarde-1550/wereld/:pad*",
      },
    ]);
  });

  it("negeert witruimte en slashes achteraan", () => {
    const [eerste] = oudenaardeWereldRewrites("  https://wereld.example/// ");
    expect(eerste.destination).toBe(`https://wereld.example${OUDENAARDE_WERELD_PAD}/index.html`);
  });

  it("laat http enkel toe voor localhost", () => {
    expect(oudenaardeWereldRewrites("http://localhost:5199")).toHaveLength(2);
    expect(oudenaardeWereldRewrites("http://127.0.0.1:5199")).toHaveLength(2);
    expect(oudenaardeWereldRewrites("http://wereld.example")).toEqual([]);
  });

  it.each([undefined, "", "  ", "geen-url", "ftp://wereld.example", "https://wereld.example/sub", "https://wereld.example?x=1"])(
    "maakt geen rewrites voor %j",
    (waarde) => {
      expect(oudenaardeWereldRewrites(waarde)).toEqual([]);
    },
  );
});
