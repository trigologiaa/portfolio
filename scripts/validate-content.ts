import path from "node:path";
import { contentLocales } from "@/lib/content/loader";
import { validateContent } from "@/lib/content/validate";
import { findMissingCvFiles } from "@/lib/cv";

const errors: string[] = validateContent(path.join(process.cwd(), "content"));
const missingCv: string[] = findMissingCvFiles(
  path.join(process.cwd(), "public", "cv"),
  contentLocales,
);

for (const file of missingCv) {
  console.warn(
    `warning: ${file} is missing, so the CV button is hidden in that language`,
  );
}

if (errors.length > 0) {
  console.error(
    `Content validation failed (${errors.length} problem${errors.length === 1 ? "" : "s"}):`,
  );
  for (const error of errors) {
    console.error(`  - ${error}`);
  }
  process.exit(1);
}

console.log("Content OK");
