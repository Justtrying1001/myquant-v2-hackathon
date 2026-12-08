import { notFound } from "next/navigation";
import DemoClient from "@/features/demo/demo-client";
import { resolveRoute } from "@/lib/routes";
import { quants } from "@/lib/demo";

export default async function AppPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;
  const path = `/app${slug?.length ? `/${slug.join("/")}` : ""}`;
  const route = resolveRoute(path);
  if (
    !route ||
    (route.profileId && !quants.some((q) => q.id === route.profileId))
  )
    notFound();
  return <DemoClient initialPath={path} />;
}
