import Image from "next/image";
import styles from "./Portret.module.css";

// Klaas' echte foto in een papieren medaillon, vastgeprikt op de bovenrand
// van het eerste kaartje van de home. Meteen zichtbaar: het eerste scherm
// krijgt de meeste aandacht, en een echt gezicht naast de naam bouwt
// vertrouwen. De wollen Klaas (herkenning, zijn merkbeeld) is het logo in de
// header, op elke pagina. Asset: public/portret/klaas-foto.webp (profielfoto
// in dezelfde cirkel en rand als de wollen versie).

interface PortretProps {
  /** bv. "Foto van Klaas Vanslambrouck" (de naam staat al in de h1) */
  alt: string;
}

export default function Portret({ alt }: PortretProps) {
  return (
    <Image
      className={styles.portret}
      src="/portret/klaas-foto.webp"
      width={480}
      height={480}
      sizes="(max-width: 760px) 128px, (max-width: 1023px) and (orientation: portrait) 128px, 188px"
      alt={alt}
      data-portret-hero
      preload
      loading="eager"
      fetchPriority="high"
    />
  );
}
