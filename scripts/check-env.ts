import { loadEnvConfig } from "@next/env";
import {
  type GithubConfigResult,
  readGithubConfig,
} from "../src/features/projects/github/config";
import { getUrl } from "../src/lib/seo";

loadEnvConfig(process.cwd());

const problems: string[] = [];

const github: GithubConfigResult = readGithubConfig(process.env);

if (!github.ok) {
  problems.push(`Missing environment variables: ${github.missing.join(", ")}`);
}

try {
  getUrl(process.env);
} catch (error) {
  problems.push(error instanceof Error ? error.message : String(error));
}

if (problems.length > 0) {
  for (const problem of problems) {
    console.error(problem);
  }
  console.error(
    "Copy .env.example to .env.local and fill it in (or set GH_DATA_SOURCE=fixture for the GitHub data).",
  );
  process.exit(1);
}

console.log("Environment OK");
