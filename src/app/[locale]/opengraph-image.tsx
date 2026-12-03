import { ImageResponse } from "next/og";
import { getProfile, type Profile } from "@/lib/content";
import {
  OG_IMAGE_CONTENT_TYPE,
  OG_IMAGE_SIZE,
  OgCard,
  type OgImageSize,
} from "@/lib/og-card";
import { siteConfig } from "@/lib/site";

interface ImageProps {
  params: Promise<{ locale: string }>;
}

export const alt: string = `${siteConfig.name} — Portfolio`;
export const size: OgImageSize = OG_IMAGE_SIZE;
export const contentType: string = OG_IMAGE_CONTENT_TYPE;

export default async function Image({
  params,
}: ImageProps): Promise<ImageResponse> {
  const { locale } = await params;
  const profile: Profile = getProfile(locale);
  return new ImageResponse(
    <OgCard
      eyebrow="Portfolio"
      title={profile.name}
      subtitle={profile.headline}
    />,
    size,
  );
}
