import { ProjectPassportView } from "@/components/projects/project-passport-view";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <ProjectPassportView
      slug={slug}
      backHref="/projects"
      backLabel="Back to Ecosystem Projects"
    />
  );
}
