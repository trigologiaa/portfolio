import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import type { Project } from "@/features/projects/curation/curate";
import { getProjects } from "@/features/projects/get-projects";
import { routing } from "@/i18n/routing";
import { buildSitemapEntries, getUrl, type SitemapProject } from "@/lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");
  const { projects } = await getProjects(routing.defaultLocale);
  return buildSitemapEntries({
    siteUrl: getUrl(),
    projects: projects.map(
      (project: Project): SitemapProject => ({
        slug: project.slug,
        pushedAt: project.repository.pushedAt,
      }),
    ),
    now: new Date(),
  });
}
