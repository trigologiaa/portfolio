import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CvLink } from "@/components/cv-link";
import type { CvInformation } from "@/lib/cv";
import { renderWithProviders } from "../render-with-providers";

const cv: CvInformation = {
  href: "/cv/cv-en.pdf",
  fileName: "CV-Ada-Lovelace-EN.pdf",
  sizeLabel: "120 KB",
};

describe("CvLink", (): void => {
  it("downloads the PDF with a descriptive file name", (): void => {
    renderWithProviders(<CvLink cv={cv} />);
    const link: HTMLElement = screen.getByRole("link", { name: /Download CV/ });
    expect(link).toHaveAttribute("href", "/cv/cv-en.pdf");
    expect(link).toHaveAttribute("download", "CV-Ada-Lovelace-EN.pdf");
  });

  it("tells the format and the size, and includes them in the accessible name", (): void => {
    renderWithProviders(<CvLink cv={cv} />);
    expect(screen.getByText("PDF · 120 KB")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Download CV PDF · 120 KB" }),
    ).toBeInTheDocument();
  });

  it("is translated", (): void => {
    renderWithProviders(<CvLink cv={{ ...cv, href: "/cv/cv-es.pdf" }} />, {
      locale: "es",
    });
    expect(screen.getByRole("link", { name: /Descargar CV/ })).toHaveAttribute(
      "href",
      "/cv/cv-es.pdf",
    );
  });
});
