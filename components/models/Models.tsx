"use client";

import { MaterialProvider } from "./kit";
import { EvidenceShelf } from "./EvidenceShelf";
import { InspectionRig } from "./InspectionRig";
import { Keyboard } from "./Keyboard";
import { Medals } from "./Medals";
import { Platform } from "./Platform";
import { ProductionLine } from "./ProductionLine";
import { Runner } from "./Runner";
import { Storefront } from "./Storefront";

/** Every model lives in the one canvas and draws only while its slot is on screen. */
export function Models() {
  return (
    <MaterialProvider>
      <InspectionRig />
      <EvidenceShelf />
      <ProductionLine />
      <Platform />
      <Storefront />
      <Runner />
      <Keyboard />
      <Medals />
    </MaterialProvider>
  );
}
