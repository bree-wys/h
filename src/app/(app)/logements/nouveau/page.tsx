import { Suspense } from "react";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { listCleaners } from "@/lib/data";
import { createProperty } from "@/app/actions/properties";
import { PropertyForm } from "@/components/property-form";
import { PageHeader, PageSkeleton, Section } from "@/components/ui";

export const metadata: Metadata = { title: "Nouveau logement" };

async function NewProperty() {
  await requireAdmin();
  const cleaners = await listCleaners();
  return (
    <div className="max-w-3xl">
      <PageHeader title="Nouveau logement" back={{ href: "/logements", label: "Logements" }} />
      <Section>
        <PropertyForm action={createProperty} cleaners={cleaners} submitLabel="Créer le logement" />
      </Section>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewProperty />
    </Suspense>
  );
}
