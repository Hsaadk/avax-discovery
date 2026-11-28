import { ProjectPassportView } from "@/components/projects/project-passport-view";

export default async function DappDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ProjectPassportView slug={slug} backHref="/dapps" backLabel="Back to dApp Explorer" />;
}
