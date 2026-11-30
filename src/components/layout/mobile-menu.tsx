"use client";

import { Menu } from "lucide-react";
import { useTranslations } from "next-intl";
import { type ReactElement, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { CvInformation } from "@/lib/cv";
import { CvLink } from "../cv-link";
import { NavLinks } from "./nav-links";

export function MobileMenu({
  cv,
}: {
  cv?: CvInformation | null | undefined;
}): ReactElement {
  const t: ReturnType<typeof useTranslations<"Nav">> = useTranslations("Nav");
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="md:hidden"
          aria-label={t("openMenu")}
        >
          <Menu aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right">
        <SheetHeader>
          <SheetTitle>{t("menu")}</SheetTitle>
          <SheetDescription className="sr-only">{t("main")}</SheetDescription>
        </SheetHeader>
        <NavLinks className="px-4" onNavigate={(): void => setOpen(false)} />
        {cv && (
          <div className="px-4 pt-4">
            <CvLink cv={cv} className="w-full" />
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
