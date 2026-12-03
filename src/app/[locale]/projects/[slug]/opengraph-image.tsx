import { ImageResponse } from "next/og";
import type { Project } from "@/features/projects/curation/curate";
import { getProjects } from "@/features/projects/get-projects";
import { findProject } from "@/features/projects/navigation";
import {
  getProjectSummary,
  getProjectTitle,
} from "@/features/projects/presentation";
import { getProjectTech } from "@/features/projects/tech";
import {
  OG_IMAGE_CONTENT_TYPE,
  OG_IMAGE_SIZE,
  OgCard,
  type OgImageSize,
} from "@/lib/og-card";
import { siteConfig } from "@/lib/site";

const MAX_SUBTITLE_LENGTH: number = 90;
const MAX_TAGS: number = 4;

interface ImageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export const size: OgImageSize = OG_IMAGE_SIZE;
export const contentType: string = OG_IMAGE_CONTENT_TYPE;

export default async function Image({
  params,
}: ImageProps): Promise<ImageResponse> {
  const { locale, slug } = await params;
  const { projects } = await getProjects(locale);
  const project: Project | null = findProject(projects, slug);
  if (!project) {
    return new ImageResponse(
      <OgCard eyebrow="Portfolio" title={siteConfig.name} />,
      size,
    );
  }

  return new ImageResponse(
    <OgCard
      eyebrow={siteConfig.name}
      title={getProjectTitle(project)}
      subtitle={getProjectSummary(project)?.slice(0, MAX_SUBTITLE_LENGTH)}
      tags={getProjectTech(project).slice(0, MAX_TAGS)}
    />,
    size,
  );
}
