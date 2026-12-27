import { blueprintCad } from "./blueprintCad";
import { champagneNoir } from "./champagneNoir";
import { cupertinoSoft } from "./cupertinoSoft";
import { jobsiteRugged } from "./jobsiteRugged";
import { linearUtilitarian } from "./linearUtilitarian";
import { neoBrutalistInk } from "./neoBrutalistInk";
import { playfulArcade } from "./playfulArcade";
import { printEditorial } from "./printEditorial";
import { swissMonochrome } from "./swissMonochrome";
import { terminalOps } from "./terminalOps";

export {
  borderWeights,
  radiusFeels,
  type BorderWeight,
  type Feel,
  type RadiusFeel,
  type Skin,
} from "./skin";

export const skins = {
  linearUtilitarian,
  cupertinoSoft,
  printEditorial,
  neoBrutalistInk,
  terminalOps,
  playfulArcade,
  swissMonochrome,
  jobsiteRugged,
  champagneNoir,
  blueprintCad,
} as const;
export type SkinName = keyof typeof skins;
export const skinNames = Object.keys(skins) as SkinName[];
