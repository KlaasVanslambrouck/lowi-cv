"use client";

import { useId, useState, useSyncExternalStore } from "react";
import NidusDashboardDetailView from "@/components/nidus/NidusDashboardDetail";
import NidusEnergyDetailView from "@/components/nidus/NidusEnergyDetail";
import { useLanguage } from "@/hooks/useLanguage";
import type { Bilingual } from "@/types/content";
import type {
  NidusDashboardDetail,
  NidusEnergyDetail,
  NidusMockupScreen,
  NidusMockupWidget,
  NidusSidebarItem,
} from "@/types/nidusCaseStudy";
import styles from "@/styles/nidusMockup.module.css";

type Device = "web" | "mobile";

// Op een smal scherm is de webweergave onleesbaar samengeperst: daar start
// de mockup in "Mobiel" (review 17/12). Server en eerste render = web.
const SMAL = "(max-width: 600px)";
function abonneerSmal(callback: () => void) {
  const query = window.matchMedia(SMAL);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
const isSmal = () => window.matchMedia(SMAL).matches;
const nietSmal = () => false;

interface NidusMockupsProps {
  mockups: NidusMockupScreen[];
  sidebarItems: NidusSidebarItem[];
  dashboardDetail: NidusDashboardDetail;
  energyDetail: NidusEnergyDetail;
  note: Bilingual;
}

interface WidgetCardProps {
  widget: NidusMockupWidget;
  translate: (text: Bilingual) => string;
}

function WidgetCard({ widget, translate }: WidgetCardProps) {
  return (
    <div className={styles.widgetCard}>
      <p className={styles.widgetLabel}>{translate(widget.label)}</p>
      <p className={styles.widgetValue}>{widget.value}</p>
      {widget.meta ? (
        <p className={styles.widgetMeta}>{translate(widget.meta)}</p>
      ) : null}
    </div>
  );
}

// Slotje bij een onderdeel dat niet in de reconstructie zit.
function Slotje() {
  return (
    <svg
      className={styles.slotje}
      viewBox="0 0 12 12"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="2.25" y="5.25" width="7.5" height="5.5" rx="1.2" />
      <path d="M4 5.25 V3.8 a2 2 0 0 1 4 0 V5.25" />
    </svg>
  );
}

export default function NidusMockups({
  mockups,
  sidebarItems,
  dashboardDetail,
  energyDetail,
  note,
}: NidusMockupsProps) {
  const { language, t } = useLanguage();
  const smal = useSyncExternalStore(abonneerSmal, isSmal, nietSmal);
  const [gekozen, setDevice] = useState<Device | null>(null);
  const device: Device = gekozen ?? (smal ? "mobile" : "web");
  const [activeScreenId, setActiveScreenId] = useState(
    () => mockups[0]?.id ?? "",
  );
  // kondigt een schermwissel aan voor schermlezers (leeg tot de eerste wissel)
  const [melding, setMelding] = useState("");
  const captionId = useId();

  const activeScreen =
    mockups.find((screen) => screen.id === activeScreenId) ?? mockups[0];

  if (!activeScreen) {
    return <p className={styles.note}>{t(note)}</p>;
  }

  const deviceLabels = {
    web: "Web",
    mobile: language === "nl" ? "Mobiel" : "Mobile",
  } satisfies Record<Device, string>;

  const schermNaam = (id: string) => {
    const item = sidebarItems.find((sidebarItem) => sidebarItem.id === id);
    const screen = mockups.find((mockup) => mockup.id === id);
    return item ? t(item.label) : screen ? t(screen.navLabel) : id;
  };

  const kiesScherm = (id: string) => {
    if (id === activeScreen.id) return;
    setActiveScreenId(id);
    setMelding(
      language === "nl"
        ? `Scherm ${schermNaam(id)} getoond`
        : `${schermNaam(id)} screen shown`,
    );
  };

  // De mockup is een afbeelding van een app, geen deel van de site: binnenin
  // dus geen landmarks (nav, aside, region) en geen aria-current="page".
  const renderMobileTabs = () => (
    <div
      className={styles.mobileTabs}
      role="group"
      aria-label={language === "nl" ? "Schermen van de app" : "App screens"}
    >
      {mockups.map((screen) => {
        const isActive = screen.id === activeScreen.id;
        const sidebarItem = sidebarItems.find((item) => item.id === screen.id);

        return (
          <button
            key={screen.id}
            type="button"
            className={isActive ? styles.mobileTabActive : styles.mobileTab}
            aria-pressed={isActive}
            onClick={() => kiesScherm(screen.id)}
          >
            <span aria-hidden="true">{sidebarItem?.icon}</span>
            {t(sidebarItem?.label ?? screen.navLabel)}
          </button>
        );
      })}
    </div>
  );

  const screenContent = (
    <div key={activeScreen.id} className={styles.screenContent}>
      {activeScreen.id === "dashboard" ? (
        <NidusDashboardDetailView detail={dashboardDetail} />
      ) : activeScreen.id === "energie" ? (
        <NidusEnergyDetailView detail={energyDetail} />
      ) : (
        <>
          <p className={styles.productLabel}>NIDUS</p>
          <p className={styles.screenTitle}>{t(activeScreen.title)}</p>
          <div
            className={
              device === "web" ? styles.widgetGrid : styles.widgetStack
            }
          >
            {activeScreen.widgets.map((widget) => (
              <WidgetCard
                key={`${activeScreen.id}-${widget.label.en}`}
                widget={widget}
                translate={t}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );

  // scrollbaar vlak: met het toetsenbord bereikbaar (WCAG 2.1.1), met een
  // naam maar zonder landmark-rol
  const scrollVlak = {
    tabIndex: 0,
    role: "group",
    "aria-label":
      language === "nl"
        ? `Scherm ${t(activeScreen.title)}, scrollbaar`
        : `${t(activeScreen.title)} screen, scrollable`,
  } as const;

  return (
    <div
      className={styles.mockups}
      role="group"
      aria-roledescription={language === "nl" ? "reconstructie" : "reconstruction"}
      aria-label={language === "nl" ? "Interface van Nidus" : "Nidus interface"}
      aria-describedby={captionId}
    >
      <p id={captionId} className={styles.note}>
        {t(note)}
      </p>

      <div
        className={styles.deviceToggle}
        role="group"
        aria-label={language === "nl" ? "Apparaatweergave" : "Device view"}
      >
        {(Object.keys(deviceLabels) as Device[]).map((deviceOption) => {
          const isActive = device === deviceOption;

          return (
            <button
              key={deviceOption}
              type="button"
              className={isActive ? styles.deviceActive : styles.deviceButton}
              aria-pressed={isActive}
              onClick={() => setDevice(deviceOption)}
            >
              {deviceLabels[deviceOption]}
            </button>
          );
        })}
      </div>

      {device === "web" ? (
        <div className={`${styles.nidusFrame} ${styles.browserFrame}`}>
          <div className={styles.browserChrome}>
            <div className={styles.windowControls} aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
          </div>
          <div className={styles.webLayout}>
            <div className={styles.sidebar}>
              <div className={styles.sidebarBrand}>
                <p>NIDUS</p>
                <span>{dashboardDetail.greetingName}</span>
              </div>

              <div
                className={styles.sidebarNav}
                role="group"
                aria-label={
                  language === "nl" ? "Schermen van de app" : "App screens"
                }
              >
                {sidebarItems.map((item) => {
                  if (!item.enabled) {
                    // Niet nagebouwd: herkenbaar aan het slotje, niet aan een
                    // lage contrast. Voor schermlezers bestaan enkel de twee
                    // schermen die werken.
                    return (
                      <span
                        key={item.id}
                        className={styles.sidebarItemDisabled}
                        aria-hidden="true"
                      >
                        <span>{item.icon}</span>
                        {t(item.label)}
                        <Slotje />
                      </span>
                    );
                  }

                  const isActive = item.id === activeScreen.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={
                        isActive
                          ? styles.sidebarItemActive
                          : styles.sidebarItem
                      }
                      aria-pressed={isActive}
                      onClick={() => kiesScherm(item.id)}
                    >
                      <span aria-hidden="true">{item.icon}</span>
                      {t(item.label)}
                    </button>
                  );
                })}
              </div>

              <p className={styles.sidebarUitleg} aria-hidden="true">
                <Slotje />
                {language === "nl"
                  ? "Onderdelen met een slotje zitten niet in deze reconstructie."
                  : "Sections with a lock are not part of this reconstruction."}
              </p>
            </div>

            <div className={styles.contentPane} {...scrollVlak}>
              {screenContent}
            </div>
          </div>
        </div>
      ) : (
        <div className={`${styles.nidusFrame} ${styles.phoneFrame}`}>
          <div className={styles.phoneStatus} aria-hidden="true">
            <span>9:41</span>
            <span className={styles.phoneNotch} />
            <span>5G&nbsp;&nbsp;100%</span>
          </div>
          <div className={styles.phoneBody} {...scrollVlak}>
            {screenContent}
          </div>
          {renderMobileTabs()}
        </div>
      )}

      <p className={styles.srOnly} aria-live="polite">
        {melding}
      </p>
    </div>
  );
}
