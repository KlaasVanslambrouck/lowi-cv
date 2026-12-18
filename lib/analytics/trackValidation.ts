import { normalizeReferrer } from "./privacy";
export { normalizeReferrer } from "./privacy";
import { validateSession, validateSignals, type SessionContext, type ClientSignals } from "./observationValidation";
import { publicPath } from "./session";

export const EVENT_TYPES = ["section_view", "dwell_time", "interaction"] as const;
export const DEVICE_TYPES = ["mobile", "tablet", "desktop"] as const;

export const MAX_BODY_BYTES = 4096;
export const MAX_EVENT_DATA_BYTES = 2048;
export const MAX_REFERRER_LENGTH = 255;

const MAX_ID_LENGTH = 64;
const MAX_INTERACTION_VALUE_LENGTH = 24;
const MAX_SUGGESTED_QUESTION_LENGTH = 240;
const MAX_DWELL_SECONDS = 24 * 60 * 60;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
// Sectie-ID's zijn kebab-case vanwege deze slug-regex. Interactie-ID's volgen
// snake_case en worden afzonderlijk gecontroleerd via de expliciete allowlist.
const SLUG_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;

const TOP_LEVEL_KEYS = [
  "sessionId",
  "eventType",
  "eventData",
  "referrer",
  "deviceType",
  "eventId",
  "path",
  "session",
  "signals",
] as const;
const LANGUAGE_VALUES = ["nl", "en"] as const;
const THEME_VALUES = ["dark", "light"] as const;
const XRAY_VALUES = ["on", "off"] as const;
const JARVIS_QUESTION_SOURCE_VALUES = ["suggested", "typed"] as const;
const INTERACTION_IDS = [
  "page_view",
  "cv_download",
  "language_toggle",
  "theme_toggle",
  "xray_toggle",
  "project_exploded_open",
  "skill_node_hover",
  "jarvis_panel_open",
  "jarvis_question_asked",
  "jarvis_proactive_shown",
  "jarvis_proactive_clicked",
  "nidus_cta_hero",
  "nidus_cta_about",
  "nidus_cta_projects",
  "nidus_cta_lowi",
  "nidus_cta_skills",
  "nidus_cta_duo",
  "lowi_cel_cta_nidus",
  "lowi_cta_celpagina",
  "lowi_cta_duo",
  "kerst_case_cta",
  "lowi_cel_cta_oudenaarde",
  "oudenaarde_cta_home",
  "sitefilm_open",
  "sitefilm_einde",
] as const;

export type EventType = (typeof EVENT_TYPES)[number];
export type DeviceType = (typeof DEVICE_TYPES)[number];
export type CtaInteractionId =
  | "nidus_cta_hero"
  | "nidus_cta_about"
  | "nidus_cta_projects"
  | "nidus_cta_lowi"
  | "nidus_cta_skills"
  | "nidus_cta_duo"
  | "lowi_cel_cta_nidus"
  | "lowi_cta_celpagina"
  | "lowi_cta_duo"
  | "kerst_case_cta"
  | "lowi_cel_cta_oudenaarde"
  | "oudenaarde_cta_home"
  | "sitefilm_open"
  | "sitefilm_einde";
type SectionEventData = {
  sectionId: string;
};

type DwellTimeEventData = {
  sectionId: string;
  seconds: number;
  activeSeconds?: number;
  impressionId?: string;
  dwellVersion?: 2;
};

type InteractionEventData =
  | { interactionId: "page_view" | "cv_download" }
  | { interactionId: "language_toggle"; value: "nl" | "en" }
  | { interactionId: "theme_toggle"; value: "dark" | "light" }
  | { interactionId: "xray_toggle"; value: "on" | "off" }
  | { interactionId: "project_exploded_open"; projectId: string }
  | { interactionId: "skill_node_hover"; skillId: string }
  | { interactionId: "jarvis_panel_open" }
  | {
      interactionId: "jarvis_question_asked";
      questionSource: "suggested" | "typed";
    }
  | { interactionId: "jarvis_proactive_shown"; sectionId: string }
  | { interactionId: CtaInteractionId }
  | {
      interactionId: "jarvis_proactive_clicked";
      sectionId: string;
      suggestedQuestion: string;
    };

export type AnalyticsEventData =
  | SectionEventData
  | DwellTimeEventData
  | InteractionEventData;

export interface TrackPayload {
  sessionId: string;
  eventType: EventType;
  eventData: AnalyticsEventData;
  referrer: string | null;
  deviceType: DeviceType | null;
  eventId?: string;
  path?: string;
  session?: SessionContext;
  signals?: ClientSignals;
}

export function byteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

export function isJsonContentType(contentType: string | null): boolean {
  return (
    contentType
      ?.split(";")[0]
      ?.trim()
      .toLowerCase() === "application/json"
  );
}


function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOnlyKeys(
  record: Record<string, unknown>,
  allowedKeys: readonly string[],
): boolean {
  return Object.keys(record).every((key) => allowedKeys.includes(key));
}

function readEnum<TAllowed extends readonly string[]>(
  value: unknown,
  allowedValues: TAllowed,
): TAllowed[number] | null {
  if (
    typeof value !== "string" ||
    value.length > MAX_INTERACTION_VALUE_LENGTH ||
    !allowedValues.includes(value)
  ) {
    return null;
  }

  return value;
}

function readBoundedString(
  value: unknown,
  maxLength: number,
  pattern?: RegExp,
): string | null {
  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) return null;
  if (pattern && !pattern.test(trimmed)) return null;

  return trimmed;
}

function readSlugId(value: unknown): string | null {
  return readBoundedString(value, MAX_ID_LENGTH, SLUG_ID_PATTERN);
}

function validateSectionEventData(
  eventData: Record<string, unknown>,
): SectionEventData | null {
  if (!hasOnlyKeys(eventData, ["sectionId"])) return null;

  const sectionId = readSlugId(eventData.sectionId);
  return sectionId ? { sectionId } : null;
}

function validateDwellTimeEventData(
  eventData: Record<string, unknown>,
): DwellTimeEventData | null {
  if (!hasOnlyKeys(eventData, ["sectionId", "seconds", "activeSeconds", "impressionId", "dwellVersion"])) return null;

  const sectionId = readSlugId(eventData.sectionId);
  const seconds = eventData.seconds;

  if (
    !sectionId ||
    typeof seconds !== "number" ||
    !Number.isFinite(seconds) ||
    seconds <= 0 ||
    seconds > MAX_DWELL_SECONDS
  ) {
    return null;
  }

  if (eventData.dwellVersion !== undefined || eventData.activeSeconds !== undefined || eventData.impressionId !== undefined) {
    const activeSeconds = eventData.activeSeconds;
    const impressionId = readBoundedString(eventData.impressionId, 36, UUID_PATTERN);
    if (eventData.dwellVersion !== 2 || !impressionId || typeof activeSeconds !== "number" || !Number.isFinite(activeSeconds) || activeSeconds < 0 || activeSeconds > MAX_DWELL_SECONDS) return null;
    // A previously sub-second active remainder can cross the threshold in this packet.
    if (activeSeconds > seconds + 1) return null;
    return { sectionId, seconds, activeSeconds, impressionId, dwellVersion: 2 };
  }
  return { sectionId, seconds };
}

function validateInteractionEventData(
  eventData: Record<string, unknown>,
): InteractionEventData | null {
  const interactionId = readEnum(eventData.interactionId, INTERACTION_IDS);
  if (!interactionId) return null;

  switch (interactionId) {
    case "page_view":
    case "cv_download":
      return hasOnlyKeys(eventData, ["interactionId"]) ? { interactionId } : null;
    case "language_toggle": {
      if (!hasOnlyKeys(eventData, ["interactionId", "value"])) return null;
      const value = readEnum(eventData.value, LANGUAGE_VALUES);
      return value ? { interactionId, value } : null;
    }
    case "theme_toggle": {
      if (!hasOnlyKeys(eventData, ["interactionId", "value"])) return null;
      const value = readEnum(eventData.value, THEME_VALUES);
      return value ? { interactionId, value } : null;
    }
    case "xray_toggle": {
      if (!hasOnlyKeys(eventData, ["interactionId", "value"])) return null;
      const value = readEnum(eventData.value, XRAY_VALUES);
      return value ? { interactionId, value } : null;
    }
    case "project_exploded_open": {
      if (!hasOnlyKeys(eventData, ["interactionId", "projectId"])) return null;
      const projectId = readSlugId(eventData.projectId);
      return projectId ? { interactionId, projectId } : null;
    }
    case "skill_node_hover": {
      if (!hasOnlyKeys(eventData, ["interactionId", "skillId"])) return null;
      const skillId = readSlugId(eventData.skillId);
      return skillId ? { interactionId, skillId } : null;
    }
    case "jarvis_panel_open": {
      return hasOnlyKeys(eventData, ["interactionId"])
        ? { interactionId }
        : null;
    }
    case "jarvis_question_asked": {
      if (!hasOnlyKeys(eventData, ["interactionId", "questionSource"])) {
        return null;
      }

      const questionSource = readEnum(
        eventData.questionSource,
        JARVIS_QUESTION_SOURCE_VALUES,
      );
      return questionSource ? { interactionId, questionSource } : null;
    }
    case "nidus_cta_hero":
    case "nidus_cta_about":
    case "nidus_cta_projects":
    case "nidus_cta_lowi":
    case "nidus_cta_skills":
    case "nidus_cta_duo":
    case "lowi_cel_cta_nidus":
    case "lowi_cta_celpagina":
    case "lowi_cta_duo":
    case "kerst_case_cta":
    case "lowi_cel_cta_oudenaarde":
    case "oudenaarde_cta_home":
    case "sitefilm_open":
    case "sitefilm_einde": {
      return hasOnlyKeys(eventData, ["interactionId"])
        ? { interactionId }
        : null;
    }
    case "jarvis_proactive_shown": {
      if (!hasOnlyKeys(eventData, ["interactionId", "sectionId"])) return null;
      const sectionId = readSlugId(eventData.sectionId);
      return sectionId ? { interactionId, sectionId } : null;
    }
    case "jarvis_proactive_clicked": {
      if (
        !hasOnlyKeys(eventData, [
          "interactionId",
          "sectionId",
          "suggestedQuestion",
        ])
      ) {
        return null;
      }

      const sectionId = readSlugId(eventData.sectionId);
      const suggestedQuestion = readBoundedString(
        eventData.suggestedQuestion,
        MAX_SUGGESTED_QUESTION_LENGTH,
      );

      return sectionId && suggestedQuestion
        ? { interactionId, sectionId, suggestedQuestion }
        : null;
    }
  }
}

function validateEventData(
  eventType: EventType,
  eventData: unknown,
): AnalyticsEventData | null {
  if (!isRecord(eventData)) return null;
  if (byteLength(JSON.stringify(eventData)) > MAX_EVENT_DATA_BYTES) return null;

  switch (eventType) {
    case "section_view":
      return validateSectionEventData(eventData);
    case "dwell_time":
      return validateDwellTimeEventData(eventData);
    case "interaction":
      return validateInteractionEventData(eventData);
  }
}

export function validateTrackPayload(body: unknown): TrackPayload | null {
  if (!isRecord(body) || !hasOnlyKeys(body, TOP_LEVEL_KEYS)) return null;

  const sessionId = readBoundedString(body.sessionId, 36, UUID_PATTERN);
  const eventType = readEnum(body.eventType, EVENT_TYPES);
  if (!sessionId || !eventType) return null;

  const eventData = validateEventData(eventType, body.eventData);
  if (!eventData) return null;

  if (body.referrer !== undefined && typeof body.referrer !== "string") {
    return null;
  }

  const deviceType =
    body.deviceType === undefined
      ? null
      : readEnum(body.deviceType, DEVICE_TYPES);
  if (body.deviceType !== undefined && !deviceType) return null;

  const eventId = body.eventId === undefined ? undefined : readBoundedString(body.eventId, 36, UUID_PATTERN);
  const path = body.path === undefined ? undefined : publicPath(body.path);
  const session = body.session === undefined ? undefined : validateSession(body.session);
  const signals = body.signals === undefined ? undefined : validateSignals(body.signals);
  if (eventId === null || path === null || session === null || signals === null) return null;

  return {
    sessionId: sessionId.toLowerCase(),
    eventType,
    eventData,
    referrer:
      typeof body.referrer === "string"
        ? normalizeReferrer(body.referrer)
        : null,
    deviceType,
    ...(eventId ? { eventId } : {}),
    ...(path ? { path } : {}),
    ...(session ? { session } : {}),
    ...(signals ? { signals } : {}),
  };
}
