"use client";

import Image from "next/image";
import Link from "next/link";
import {
  FormEvent,
  KeyboardEvent,
  MouseEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { siteChrome } from "@/content/siteChrome";
import { useAnalyticsSession } from "@/hooks/useAnalyticsSession";
import { useLanguage } from "@/hooks/useLanguage";
import type { AntwoordFragment } from "@/lib/ai/lokaalAntwoord";
import { trackEvent } from "@/lib/analytics/trackEvent";
import { localizedPath } from "@/lib/site";
import type { Bilingual } from "@/types/content";
import styles from "./JarvisAsk.module.css";

interface JarvisAskProps {
  placement?: "floating" | "inline";
}

interface JarvisSuccessResponse {
  answer: string;
  suggestedQuestions: string[];
}

// "onbereikbaar": geen API en ook geen antwoord uit de lokale kennisbank.
type RequestStatus = "idle" | "loading" | "success" | "onbereikbaar";
type JarvisQuestionSource = "suggested" | "typed";

// Een antwoord van de API is tekst; de lokale terugval geeft fragmenten uit
// de kennisbank, elk met de pagina waar het vandaan komt.
type Antwoord = { soort: "tekst"; tekst: string } | { soort: "fragmenten"; fragmenten: AntwoordFragment[] };

const JARVIS_ENDPOINT_PATH = "/api/portfolio/jarvis";

// AFSPRAAK met SiteHeader en SiteFooter: dit window-event opent het paneel
// (detail.terug = het element dat na het sluiten de focus terugkrijgt), en
// html[data-jarvis] zegt dat er een JarvisAsk op de pagina staat.
const OPEN_EVENT = "cv-jarvis-open";

// Kleine schermen (alles waar de navigatie achter de menuknop zit): de
// zwevende knop staat er enkel onderaan de pagina, zodat hij nooit over
// tekst ligt. Ingangen onderweg: het menu en de footer.
const KLEIN_SCHERM = "(max-width: 1023px), (max-height: 500px)";

const copy = {
  openButton: {
    nl: "Vraag over mijn werk",
    en: "Ask about my work",
  },
  panelTitle: {
    nl: "Vraag Jarvis",
    en: "Ask Jarvis",
  },
  panelStatus: {
    nl: "mijn digitale assistent, antwoordt uit mijn site",
    en: "my digital assistant, answers from my site",
  },
  starterLabel: {
    nl: "Startvragen",
    en: "Starter questions",
  },
  inputLabel: {
    nl: "Je vraag",
    en: "Your question",
  },
  inputPlaceholder: {
    nl: "Stel een vraag over ervaring, projecten of LOWI...",
    en: "Ask about experience, projects or LOWI...",
  },
  submit: {
    nl: "Vraag",
    en: "Ask",
  },
  loading: {
    nl: "Jarvis denkt na…",
    en: "Jarvis is thinking…",
  },
  onbereikbaar: {
    nl: "Jarvis is even niet bereikbaar. Je vraag mag ook rechtstreeks naar mij:",
    en: "Jarvis is unavailable right now. You can also send your question straight to me:",
  },
  ofBekijk: {
    nl: "Of bekijk",
    en: "Or have a look at",
  },
  mijnCv: {
    nl: "mijn CV",
    en: "my CV",
  },
  answerLabel: {
    nl: "Antwoord",
    en: "Answer",
  },
  leesVerder: {
    nl: "Lees verder:",
    en: "Read more:",
  },
  questionLabel: {
    nl: "Vraag",
    en: "Question",
  },
  followUpLabel: {
    nl: "Verder vragen",
    en: "Follow up",
  },
  contactPrompt: {
    nl: "Liever rechtstreeks?",
    en: "Rather talk directly?",
  },
  contactLink: {
    nl: "Mail me",
    en: "Email me",
  },
  close: {
    nl: "Sluit Jarvis",
    en: "Close Jarvis",
  },
} satisfies Record<string, Bilingual>;

// `bronnen`: de chunks van de lokale kennisbank die deze vraag beantwoorden
// als de API niet bereikbaar is (lib/ai/lokaalAntwoord).
const starterQuestions: { vraag: Bilingual; bronnen: string[] }[] = [
  {
    vraag: { nl: "Wat bouwde Klaas in Nidus?", en: "What did Klaas build in Nidus?" },
    bronnen: ["system-lowi-nidus"],
  },
  {
    vraag: { nl: "Hoe pakt Klaas een AI-traject aan?", en: "How does Klaas approach an AI project?" },
    bronnen: ["system-about-me", "experience-in-the-pocket"],
  },
  {
    vraag: { nl: "Vat zijn ervaring samen.", en: "Summarize his experience." },
    bronnen: ["experience-in-the-pocket", "experience-itineris-nv"],
  },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readAnswer(payload: Record<string, unknown>): string | null {
  const answer = payload.answer;
  if (typeof answer === "string") return answer;

  if (isRecord(answer) && typeof answer.text === "string") {
    return answer.text;
  }

  return null;
}

function readSuggestedQuestions(payload: Record<string, unknown>): string[] {
  const suggestions = payload.suggestedQuestions;
  if (!Array.isArray(suggestions)) return [];

  return suggestions.filter(
    (suggestion): suggestion is string =>
      typeof suggestion === "string" && suggestion.trim().length > 0
  );
}

function parseJarvisResponse(payload: unknown): JarvisSuccessResponse | null {
  if (!isRecord(payload)) return null;

  const answer = readAnswer(payload);
  if (answer === null) return null;

  return {
    answer,
    suggestedQuestions: readSuggestedQuestions(payload),
  };
}

function jarvisEndpoint(): string | null {
  const baseUrl = process.env.NEXT_PUBLIC_NIDUS_API_URL?.trim();
  if (!baseUrl) return null;
  return `${baseUrl.replace(/\/+$/, "")}${JARVIS_ENDPOINT_PATH}`;
}

export default function JarvisAsk({ placement = "floating" }: JarvisAskProps) {
  const { language, t } = useLanguage();
  const sessionId = useAnalyticsSession();
  const titleId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  // wie na het sluiten de focus terugkrijgt (standaard de zwevende knop)
  const terugRef = useRef<HTMLElement | null>(null);

  // Zwevende knop: tijdelijk weg tijdens naar beneden scrollen, terug bij
  // omhoog scrollen of onderaan de pagina, zodat hij geen tekst bedekt
  // terwijl je leest (feat/diorama-paginas). Met focus blijft hij zichtbaar
  // (CSS :focus-within). Enkel een klasse, geen state.
  useEffect(() => {
    if (placement !== "floating") return;
    let vorige = window.scrollY;
    const klein = window.matchMedia?.(KLEIN_SCHERM);
    // Home: ook op desktop verstopt zolang het eerste kaartje (met Klaas'
    // foto) in beeld is; anders staan er vier Klaasen tegelijk in beeld
    // (logo, foto, standee, Jarvis). Met focus of open paneel blijft hij.
    const home = Boolean(document.querySelector("[data-portret-hero]"));
    function opScroll() {
      const root = rootRef.current;
      if (!root) return;
      const y = window.scrollY;
      const onderaan = window.innerHeight + y >= document.documentElement.scrollHeight - 80;
      if (klein?.matches) {
        // klein scherm: enkel onderaan, nooit over de tekst
        root.classList.toggle(styles.verstopt, !onderaan);
      } else if (home && y < window.innerHeight * 0.5) root.classList.add(styles.verstopt);
      else if (y - vorige > 6 && y > 160 && !onderaan) root.classList.add(styles.verstopt);
      else if (vorige - y > 6 || onderaan) root.classList.remove(styles.verstopt);
      vorige = y;
    }
    if (home || klein?.matches) rootRef.current?.classList.add(styles.verstopt);
    opScroll();
    window.addEventListener("scroll", opScroll, { passive: true });
    window.addEventListener("resize", opScroll);
    return () => {
      window.removeEventListener("scroll", opScroll);
      window.removeEventListener("resize", opScroll);
    };
  }, [placement]);

  const isPanelOpenRef = useRef(false);
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<RequestStatus>("idle");
  const [lastQuestion, setLastQuestion] = useState<string | null>(null);
  const [antwoord, setAntwoord] = useState<Antwoord | null>(null);
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);

  // Na het sluiten (knop, Escape of een klik naast het paneel): de focus
  // terug naar het element dat opende.
  const afgesloten = useCallback(() => {
    if (!isPanelOpenRef.current) return;
    isPanelOpenRef.current = false;
    setIsOpen(false);
    const terug = terugRef.current?.isConnected ? terugRef.current : openButtonRef.current;
    terugRef.current = null;
    terug?.focus({ preventScroll: true });
  }, []);

  const closePanel = useCallback(() => {
    const dialog = dialogRef.current;
    // close() vuurt het close-event, dat `afgesloten` aanroept
    if (dialog?.open) dialog.close();
    else afgesloten();
  }, [afgesloten]);

  const openPanel = useCallback(
    (terug?: HTMLElement | null) => {
      if (isPanelOpenRef.current) return;

      isPanelOpenRef.current = true;
      terugRef.current = terug ?? null;
      setIsOpen(true);

      if (sessionId) {
        trackEvent({
          sessionId,
          eventType: "interaction",
          eventData: { interactionId: "jarvis_panel_open" },
        });
      }
    },
    [sessionId],
  );

  // Andere ingangen (menu, footer) openen het paneel met een window-event;
  // html[data-jarvis] laat hen weten dat er een paneel is.
  useEffect(() => {
    const opVraag = (event: Event) => {
      const terug = (event as CustomEvent<{ terug?: HTMLElement | null }>).detail?.terug;
      openPanel(terug instanceof HTMLElement ? terug : null);
    };
    document.documentElement.dataset.jarvis = "";
    window.addEventListener(OPEN_EVENT, opVraag);
    return () => {
      window.removeEventListener(OPEN_EVENT, opVraag);
      delete document.documentElement.dataset.jarvis;
    };
  }, [openPanel]);

  // Echte modale dialoog: showModal() maakt de rest van de pagina inert,
  // houdt de focus binnen het paneel en sluit met Escape.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !isOpen) return;
    if (!dialog.open) dialog.showModal();
    inputRef.current?.focus();
  }, [isOpen]);

  // Een klik op de scrim (::backdrop) komt op de <dialog> zelf terecht.
  function handleDialogClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) closePanel();
  }

  // Tab loopt rond binnen het paneel. showModal() houdt de pagina al inert,
  // maar na het laatste element gaat de focus anders even naar de browser.
  function handleDialogKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== "Tab") return;
    const stops = [...event.currentTarget.querySelectorAll<HTMLElement>("a[href], button, input")];
    const eerste = stops[0];
    const laatste = stops[stops.length - 1];
    if (!eerste || !laatste) return;
    const actief = document.activeElement;
    if (event.shiftKey && actief === eerste) {
      event.preventDefault();
      laatste.focus();
    } else if (!event.shiftKey && actief === laatste) {
      event.preventDefault();
      eerste.focus();
    }
  }

  // Terugval zonder API: de lokale kennisbank, pas geladen wanneer nodig.
  async function antwoordLokaal(vraag: string, bronnen?: readonly string[]) {
    try {
      const { lokaalAntwoord } = await import("@/lib/ai/lokaalAntwoord");
      const fragmenten = await lokaalAntwoord(vraag, language, bronnen);
      if (fragmenten) {
        setAntwoord({ soort: "fragmenten", fragmenten });
        setInput("");
        setStatus("success");
        return;
      }
    } catch {
      // laden mislukt: de vriendelijke uitweg hieronder
    }
    setStatus("onbereikbaar");
  }

  async function askJarvis(
    question: string,
    questionSource: JarvisQuestionSource,
  ) {
    const normalizedQuestion = question.trim();
    if (!normalizedQuestion || status === "loading") return;

    const bronnen = starterQuestions.find((starter) => t(starter.vraag) === normalizedQuestion)?.bronnen;

    if (sessionId) {
      trackEvent({
        sessionId,
        eventType: "interaction",
        eventData: {
          interactionId: "jarvis_question_asked",
          questionSource,
        },
      });
    }

    setStatus("loading");
    setLastQuestion(normalizedQuestion);
    setAntwoord(null);
    setSuggestedQuestions([]);

    // Geen koppeling of geen sessie: meteen de lokale kennisbank.
    const endpoint = jarvisEndpoint();
    if (endpoint === null || sessionId === null) {
      await antwoordLokaal(normalizedQuestion, bronnen);
      return;
    }

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: normalizedQuestion,
          sessionId,
        }),
      });

      // Te veel vragen: geen lokale omweg, wel de rustige uitweg.
      if (response.status === 429) {
        setStatus("onbereikbaar");
        return;
      }

      const parsed = response.ok ? parseJarvisResponse((await response.json()) as unknown) : null;
      if (parsed === null) {
        await antwoordLokaal(normalizedQuestion, bronnen);
        return;
      }

      setAntwoord({ soort: "tekst", tekst: parsed.answer });
      setSuggestedQuestions(parsed.suggestedQuestions);
      setInput("");
      setStatus("success");
    } catch {
      await antwoordLokaal(normalizedQuestion, bronnen);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void askJarvis(input, "typed");
  }

  function handleQuestionChip(question: string) {
    // aria-disabled in plaats van disabled: de chip houdt de focus
    if (status === "loading") return;
    setInput(question);
    void askJarvis(question, "suggested");
  }

  const loading = status === "loading";
  const rootClassName =
    placement === "floating"
      ? `${styles.root} ${styles.rootFloating}`
      : `${styles.root} ${styles.rootInline}`;
  const questions =
    suggestedQuestions.length > 0
      ? suggestedQuestions
      : starterQuestions.map((starter) => t(starter.vraag));

  return (
    <div ref={rootRef} className={rootClassName}>
      <button
        ref={openButtonRef}
        type="button"
        className={styles.openButton}
        onClick={() => openPanel()}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
      >
        {/* de digitale Klaas: zijn wollen merkbeeld (de echte staat op foto) */}
        <span className={styles.openButtonAvatar} aria-hidden="true">
          <Image src="/portret/klaas-wol.webp" width={480} height={559} sizes="52px" alt="" />
        </span>
        {t(copy.openButton)}
      </button>

      {/* De klik op de dialoog zelf is enkel de scrim; Escape en de sluitknop doen hetzelfde. */}
      <dialog
        ref={dialogRef}
        className={styles.panel}
        aria-labelledby={titleId}
        onClose={afgesloten}
        onClick={handleDialogClick}
        onKeyDown={handleDialogKeyDown}
      >
        {isOpen ? (
          <div className={styles.panelBinnen}>
            <div className={styles.panelHeader}>
              <span className={styles.panelAvatar} aria-hidden="true">
                <Image src="/portret/klaas-wol.webp" width={480} height={559} sizes="48px" alt="" />
              </span>
              <div className={styles.panelKop}>
                <p className={styles.panelStatus}>{t(copy.panelStatus)}</p>
                <h2 id={titleId} className={styles.panelTitle}>
                  {t(copy.panelTitle)}
                </h2>
              </div>
              <button
                type="button"
                className={styles.closeButton}
                onClick={closePanel}
                aria-label={t(copy.close)}
              >
                <svg viewBox="0 0 14 14" aria-hidden="true" focusable="false">
                  <path d="M2 2 L12 12 M12 2 L2 12" />
                </svg>
              </button>
            </div>

            <div className={styles.questionChips} role="group" aria-label={t(copy.starterLabel)}>
              {questions.map((question) => (
                <button
                  key={question}
                  type="button"
                  className={styles.questionChip}
                  onClick={() => handleQuestionChip(question)}
                  aria-disabled={loading}
                >
                  {question}
                </button>
              ))}
            </div>

            <form className={styles.form} onSubmit={handleSubmit}>
              <label className={styles.inputLabel} htmlFor={`${titleId}-input`}>
                {t(copy.inputLabel)}
              </label>
              <div className={styles.inputRow}>
                <input
                  ref={inputRef}
                  id={`${titleId}-input`}
                  className={styles.input}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder={t(copy.inputPlaceholder)}
                  enterKeyHint="send"
                  autoComplete="off"
                  readOnly={loading}
                />
                <button
                  type="submit"
                  className={styles.submitButton}
                  aria-disabled={loading || input.trim().length === 0}
                >
                  {t(copy.submit)}
                </button>
              </div>
            </form>

            <div className={styles.answerArea}>
              {status !== "idle" && lastQuestion ? (
                <div className={styles.questionBlock}>
                  <p className={styles.blockLabel}>{t(copy.questionLabel)}</p>
                  <p>{lastQuestion}</p>
                </div>
              ) : null}

              {/* De live-regio bevat enkel de status en daarna het antwoord. */}
              <div className={styles.live} aria-live="polite">
                {loading ? <p className={styles.loadingText}>{t(copy.loading)}</p> : null}

                {status === "success" && antwoord ? (
                  <div className={styles.answerBlock}>
                    <p className={styles.blockLabel}>{t(copy.answerLabel)}</p>
                    {antwoord.soort === "tekst" ? (
                      <p>{antwoord.tekst}</p>
                    ) : (
                      antwoord.fragmenten.map((deel) => (
                        <div key={deel.chunkId} className={styles.fragment}>
                          <p className={styles.fragmentTitel}>{deel.titel}</p>
                          <p>{deel.tekst}</p>
                          {deel.bron ? (
                            <p>
                              {t(copy.leesVerder)}{" "}
                              <Link
                                className={styles.contactLink}
                                href={localizedPath(deel.bron.pad, language)}
                                onClick={closePanel}
                              >
                                {t(deel.bron.label)}
                              </Link>
                            </p>
                          ) : null}
                        </div>
                      ))
                    )}
                  </div>
                ) : null}

                {status === "onbereikbaar" ? (
                  <div className={styles.uitweg}>
                    <p>
                      {t(copy.onbereikbaar)}{" "}
                      <a className={styles.contactLink} href={`mailto:${siteChrome.email}`}>
                        {siteChrome.email}
                      </a>
                    </p>
                    <p>
                      {t(copy.ofBekijk)}{" "}
                      <Link className={styles.contactLink} href={localizedPath("/#cv", language)} onClick={closePanel}>
                        {t(copy.mijnCv)}
                      </Link>{" "}
                      {language === "nl" ? "of" : "or"}{" "}
                      <Link className={styles.contactLink} href={localizedPath("/nidus", language)} onClick={closePanel}>
                        Nidus
                      </Link>
                      .
                    </p>
                  </div>
                ) : null}
              </div>

              {status === "success" && suggestedQuestions.length > 0 ? (
                <div className={styles.followUpBlock}>
                  <p className={styles.blockLabel}>{t(copy.followUpLabel)}</p>
                  <div className={styles.followUpChips}>
                    {suggestedQuestions.map((question) => (
                      <button
                        key={question}
                        type="button"
                        className={styles.followUpChip}
                        onClick={() => handleQuestionChip(question)}
                      >
                        {question}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {status === "success" ? (
                <p className={styles.contactPrompt}>
                  {t(copy.contactPrompt)}{" "}
                  <a className={styles.contactLink} href={`mailto:${siteChrome.email}`}>
                    {t(copy.contactLink)}
                  </a>
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
