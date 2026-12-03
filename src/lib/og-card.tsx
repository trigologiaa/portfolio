import type { JSX } from "react/jsx-runtime";

export interface OgImageSize {
  width: number;
  height: number;
}

export const OG_IMAGE_SIZE: OgImageSize = { width: 1200, height: 630 };
export const OG_IMAGE_CONTENT_TYPE: string = "image/png";

interface OgCardProps {
  eyebrow: string;
  title: string;
  subtitle?: string | undefined;
  tags?: string[];
}

export function OgCard({
  eyebrow,
  title,
  subtitle,
  tags = [],
}: OgCardProps): JSX.Element {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        width: "100%",
        height: "100%",
        padding: 80,
        background: "#1e1e2e",
        color: "#cdd6f4",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ fontSize: 30, color: "#cba6f7" }}>{eyebrow}</div>
      <div
        style={{
          fontSize: 84,
          fontWeight: 700,
          marginTop: 16,
          lineHeight: 1.05,
        }}
      >
        {title}
      </div>
      {subtitle && (
        <div style={{ fontSize: 38, color: "#a6adc8", marginTop: 24 }}>
          {subtitle}
        </div>
      )}
      {tags.length > 0 && (
        <div style={{ display: "flex", gap: 12, marginTop: 40 }}>
          {tags.map(
            (tag: string): JSX.Element => (
              <div
                key={tag}
                style={{
                  fontSize: 26,
                  padding: "8px 18px",
                  borderRadius: 999,
                  background: "#313244",
                  color: "#cdd6f4",
                }}
              >
                {tag}
              </div>
            ),
          )}
        </div>
      )}
    </div>
  );
}
