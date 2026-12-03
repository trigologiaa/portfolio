import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { JsonLd } from "@/components/json-ld";
import { Mdx } from "@/components/mdx/mdx";
import { AboutSection } from "@/components/sections/about-section";
import { ContactSection } from "@/components/sections/contact-section";
import { Hero } from "@/components/sections/hero";
import { StackSection } from "@/components/sections/stack-section";
import { TimelineSection } from "@/components/sections/timeline-section";
import { ContactForm } from "@/features/contact/contact-form";
import { ProjectsSection } from "@/features/projects/components/projects-section";
import type { Project } from "@/features/projects/curation/curate";
import { getProjects } from "@/features/projects/get-projects";
import { routing } from "@/i18n/routing";
import {
  getAbout,
  getProfile,
  getStack,
  getTimeline,
  type Profile,
  type Stack,
  type Timeline,
} from "@/lib/content";
import type { CvInformation } from "@/lib/cv";
import { getCv } from "@/lib/cv-server";
import {
  buildPageMetadata,
  getUrl,
  MAX_TITLE_LENGTH,
  personJsonLd,
} from "@/lib/seo";
import { siteConfig } from "@/lib/site";
import { socialLinks } from "@/lib/social-links";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const profile: Profile = getProfile(locale);
  return {
    ...buildPageMetadata({
      locale,
      path: "/",
      title: `${profile.name} — ${profile.headline}`,
      description: profile.pitch,
      siteUrl: getUrl(),
      siteName: siteConfig.name,
    }),
    title: {
      absolute: `${profile.name} — ${profile.headline}`.slice(
        0,
        MAX_TITLE_LENGTH,
      ),
    },
  };
}

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<React.JSX.Element> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  const profile: Profile = getProfile(locale);
  const cv: CvInformation | null = getCv(locale);
  const aboutSource: string = getAbout(locale);
  const stackSource: Stack = getStack(locale);
  const timeline: Timeline = getTimeline(locale);
  const { projects } = await getProjects(locale);
  return (
    <main id="content" className="mx-auto max-w-5xl px-4">
      <JsonLd data={personJsonLd(profile, getUrl(), locale)} />
      <Hero profile={profile} cv={cv} />
      <AboutSection highlights={profile.highlights}>
        <Mdx source={aboutSource} />
      </AboutSection>
      <ProjectsSection
        projects={projects.filter((project: Project) => project.featured)}
        githubUrl={profile.links.github}
      />
      <StackSection stack={stackSource} />
      <TimelineSection entries={timeline.entries} />
      <ContactSection
        email={profile.email}
        links={socialLinks(profile.links)}
        cv={cv}
      >
        <ContactForm email={profile.email} />
      </ContactSection>
    </main>
  );
}
