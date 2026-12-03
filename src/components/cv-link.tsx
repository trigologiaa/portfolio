"use client";

import { Download } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ComponentProps, JSX } from "react";
import type { CvInformation } from "@/lib/cv";
import { Button } from "./ui/button";

interface CvLinkProps {
  cv: CvInformation;
  size?: ComponentProps<typeof Button>["size"];
  variant?: ComponentProps<typeof Button>["variant"];
  className?: string;
}

export function CvLink({
  cv,
  size = "default",
  variant = "outline",
  className,
}: CvLinkProps): JSX.Element {
  const t: ReturnType<typeof useTranslations<"Cv">> = useTranslations("Cv");
  return (
    <Button asChild size={size} variant={variant} className={className}>
      <a href={cv.href} download={cv.fileName}>
        <Download aria-hidden="true" />
        {t("download")}{" "}
        <span className="text-xs font-normal opacity-80">
          {t("meta", { size: cv.sizeLabel })}
        </span>
      </a>
    </Button>
  );
}
