"use client";

import { useState, useSyncExternalStore } from "react";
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
    <article className={styles.widgetCard}>
      <p className={styles.widgetLabel}>{translate(widget.label)}</p>
      <p className={styles.widgetValue}>{widget.value}</p>
      {widget.meta ? (
        <p className={styles.widgetMeta}>{translate(widget.meta)}</p>
      ) : null}
    </article>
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

  const activeScreen =
    mockups.find((screen) => screen.id === activeScreenId) ?? mockups[0];

  if (!activeScreen) {
    return <p className={styles.note}>{t(note)}</p>;
  }

  const deviceLabels = {
    web: "Web",
    mobile: language === "nl" ? "Mobiel" : "Mobile",
  } satisfies Record<Device, string>;

  const renderMobileTabs = () => (
    <nav
      className={styles.mobileTabs}
      aria-label={language === "nl" ? "Mockupschermen" : "Mockup screens"}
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
            onClick={() => setActiveScreenId(screen.id)}
          >
            <span aria-hidden="true">{sidebarItem?.icon}</span>
            {t(sidebarItem?.label ?? screen.navLabel)}
          </button>
        );
      })}
    </nav>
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

  return (
    <div className={styles.mockups}>
      <p className={styles.note}>{t(note)}</p>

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
            <aside className={styles.sidebar}>
              <div className={styles.sidebarBrand}>
                <p>NIDUS</p>
                <span>{dashboardDetail.greetingName}</span>
              </div>

              <nav
                className={styles.sidebarNav}
                aria-label={
                  language === "nl" ? "Nidus-navigatie" : "Nidus navigation"
                }
              >
                {sidebarItems.map((item) => {
                  if (!item.enabled) {
                    return (
                      <span
                        key={item.id}
                        className={styles.sidebarItemDisabled}
                        aria-disabled="true"
                      >
                        <span aria-hidden="true">{item.icon}</span>
                        {t(item.label)}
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
                      aria-current={isActive ? "page" : undefined}
                      onClick={() => setActiveScreenId(item.id)}
                    >
                      <span aria-hidden="true">{item.icon}</span>
                      {t(item.label)}
                    </button>
                  );
                })}
              </nav>

              <p className={styles.sidebarUitleg}>
                {language === "nl"
                  ? "Grijze onderdelen zitten niet in deze reconstructie."
                  : "Greyed-out sections are not part of this reconstruction."}
              </p>
            </aside>

            {/* scrollbaar vlak: met het toetsenbord bereikbaar (WCAG 2.1.1) */}
            <div
              className={styles.contentPane}
              tabIndex={0}
              role="region"
              aria-label={t(activeScreen.title)}
            >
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
          <div
            className={styles.phoneBody}
            tabIndex={0}
            role="region"
            aria-label={t(activeScreen.title)}
          >
            {screenContent}
          </div>
          {renderMobileTabs()}
        </div>
      )}
    </div>
  );
}
