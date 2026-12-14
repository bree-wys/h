import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { listCleaners, listProperties } from "@/lib/data";
import { today } from "@/lib/dates";
import { createCleaning } from "@/app/actions/cleanings";
import { ActionForm, SubmitButton } from "@/components/forms";
import { PageHeader, PageSkeleton, Section } from "@/components/ui";

export const metadata: Metadata = { title: "Nouveau ménage" };

async function NewCleaning() {
  await requireAdmin();
  const [properties, cleaners] = await Promise.all([listProperties(), listCleaners()]);

  return (
    <div className="max-w-2xl">
      <PageHeader
        title="Ménage ponctuel"
        description="Pour un grand ménage, un ménage entre deux séjours longs, ou un logement sans calendrier."
        back={{ href: "/menages", label: "Ménages" }}
      />
      <Section>
        {properties.length === 0 ? (
          <p className="text-sm text-slate-500">
            Ajoutez d&apos;abord un <Link className="font-semibold text-brand-700 underline" href="/logements/nouveau">logement</Link>.
          </p>
        ) : (
          <ActionForm action={createCleaning} className="space-y-5">
            <div>
              <label className="label" htmlFor="propertyId">Logement *</label>
              <select className="input" id="propertyId" name="propertyId" required defaultValue="">
                <option value="" disabled>Choisir…</option>
                {properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="date">Date *</label>
                <input className="input" type="date" id="date" name="date" required defaultValue={today()} />
              </div>
              <div>
                <label className="label" htmlFor="cleanerId">Agent</label>
                <select className="input" id="cleanerId" name="cleanerId" defaultValue="">
                  <option value="">Agent habituel du logement</option>
                  {cleaners.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="label" htmlFor="notes">Consignes particulières</label>
              <textarea className="input min-h-24" id="notes" name="notes" />
            </div>
            <SubmitButton>Planifier le ménage</SubmitButton>
          </ActionForm>
        )}
      </Section>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewCleaning />
    </Suspense>
  );
}
