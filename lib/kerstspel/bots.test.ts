import { describe, expect, it } from "vitest";
import { isKerstPad, isLinkvoorbeeld, isMens } from "./bots";

describe("isKerstPad", () => {
  it("vat de kerstpagina, het spel en alles eronder", () => {
    for (const pad of ["/kerst", "/kerst/abc", "/kerst/abc/spel", "/kerst/abc/opengraph-image", "/k", "/k/x", "/k/x/cijfers", "/k/x/assets"]) {
      expect(isKerstPad(pad), pad).toBe(true);
    }
  });

  it("laat de rest van de site met rust", () => {
    for (const pad of ["/", "/kerstmis", "/kaart", "/kk/x", "/en/kerst", "/cases/k"]) {
      expect(isKerstPad(pad), pad).toBe(false);
    }
  });
});

describe("isMens", () => {
  it("laat gewone browsers door", () => {
    for (const ua of [
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36",
      "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0",
    ]) {
      expect(isMens(ua), ua).toBe(true);
    }
  });

  it("weigert zoekmachines, AI, linkvoorbeelden en scripts", () => {
    for (const ua of [
      "Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)",
      "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ChatGPT-User/1.0; +https://openai.com/bot)",
      "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)",
      "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-User/1.0)",
      "Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)",
      "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
      "Mozilla/5.0 (Linux; Android 6.0.1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36 (compatible; GoogleOther)",
      "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/13.1.1 Safari/605.1.15 (Applebot/0.1; +http://www.apple.com/go/applebot)",
      "Mozilla/5.0 (compatible; Bytespider; spider-feedback@bytedance.com)",
      "CCBot/2.0 (https://commoncrawl.org/faq/)",
      "WhatsApp/2.24.1 A",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_11_1) AppleWebKit/601.2.4 (KHTML, like Gecko) Version/9.0.1 Safari/601.2.4 facebookexternalhit/1.1 Facebot Twitterbot/1.0",
      "TelegramBot (like TwitterBot)",
      "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)",
      "Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) SkypeUriPreview Preview/0.5",
      "Iframely/1.3.1 (+https://iframely.com/docs/about)",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/141.0.0.0 Safari/537.36",
      "curl/8.7.1",
      "python-requests/2.32.3",
      "",
    ]) {
      expect(isMens(ua), ua).toBe(false);
    }
    expect(isMens(null)).toBe(false);
  });
});

describe("isLinkvoorbeeld (enkel het voorbeeldkaartje)", () => {
  it("laat de linkvoorbeelden van WhatsApp, Meta/iMessage, Slack, Telegram en Discord door", () => {
    for (const ua of [
      "WhatsApp/2.24.1 A",
      "WhatsApp/2.23.20.0 i",
      "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_11_1) AppleWebKit/601.2.4 (KHTML, like Gecko) Version/9.0.1 Safari/601.2.4 facebookexternalhit/1.1 Facebot Twitterbot/1.0",
      "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)",
      "Slack-ImgProxy (+https://api.slack.com/robots)",
      "TelegramBot (like TwitterBot)",
      "Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)",
    ]) {
      expect(isLinkvoorbeeld(ua), ua).toBe(true);
      expect(isMens(ua), ua).toBe(false);
    }
  });

  it("niet de rest: zoekmachines, AI, andere voorbeelden, scripts en browsers", () => {
    for (const ua of [
      "Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)",
      "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)",
      "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
      "meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)",
      "Twitterbot/1.0",
      "LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) SkypeUriPreview Preview/0.5",
      "Slackbot 1.0 (+https://api.slack.com/robots)",
      "curl/8.7.1 WhatsApp/2.24.1 A",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1",
      "",
    ]) {
      expect(isLinkvoorbeeld(ua), ua).toBe(false);
    }
    expect(isLinkvoorbeeld(null)).toBe(false);
  });
});
