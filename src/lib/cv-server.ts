import path from "node:path";
import { getProfile } from "./content";
import { type CvInformation, getCvInfo } from "./cv";

const cv: string = path.join(process.cwd(), "public", "cv");

export function getCv(locale: string): CvInformation | null {
  return getCvInfo(cv, locale, getProfile(locale).name);
}
