import type { JSX } from "react/jsx-runtime";
import { serializeJsonLd } from "@/lib/seo";

interface JsonLdProps {
  data: unknown;
}

export function JsonLd({ data }: JsonLdProps): JSX.Element {
  return <script type="application/ld+json">{serializeJsonLd(data)}</script>;
}
