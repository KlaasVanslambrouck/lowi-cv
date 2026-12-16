"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import Laadscherm from "./Laadscherm";
import { type Bron, haalBron } from "./laden";

// three en het canvas laden pas in de browser.
const Runner = dynamic(() => import("./Runner"), { ssr: false, loading: () => <Laadscherm voortgang={0.1} klaar={false} /> });

export default function Spel({ sleutel }: { sleutel: string }) {
  const [bron, setBron] = useState<Bron | null>(null);

  useEffect(() => {
    let weg = false;
    haalBron(sleutel).then((b) => {
      if (!weg) setBron(b);
    });
    return () => {
      weg = true;
    };
  }, [sleutel]);

  return bron ? <Runner bron={bron} sleutel={sleutel} /> : <Laadscherm voortgang={0.05} klaar={false} />;
}
