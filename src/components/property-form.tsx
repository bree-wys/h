import type { Property } from "@/db/schema";
import type { FormState } from "@/lib/forms";
import { ActionForm, SubmitButton } from "./forms";

export function PropertyForm({
  action,
  property,
  cleaners,
  submitLabel,
}: {
  action: (state: FormState, fd: FormData) => Promise<FormState>;
  property?: Property;
  cleaners: { id: string; name: string }[];
  submitLabel: string;
}) {
  return (
    <ActionForm action={action} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="name">Nom du logement *</label>
          <input className="input" id="name" name="name" required defaultValue={property?.name} placeholder="Ex. Studio Bastos" />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="address">Adresse</label>
          <input className="input" id="address" name="address" defaultValue={property?.address} placeholder="Rue, quartier, ville" />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="icalUrl">Lien du calendrier Airbnb (iCal)</label>
          <input
            className="input font-mono text-sm"
            id="icalUrl"
            name="icalUrl"
            type="url"
            defaultValue={property?.icalUrl ?? ""}
            placeholder="https://www.airbnb.fr/calendar/ical/….ics?s=…"
          />
          <p className="hint">
            Sur Airbnb : Annonces → votre logement → Disponibilités → Connecter des calendriers →
            Exporter le calendrier. Fonctionne aussi avec Booking.com et Vrbo.
          </p>
        </div>
        <div>
          <label className="label" htmlFor="checkinTime">Heure d&apos;arrivée</label>
          <input className="input" id="checkinTime" name="checkinTime" type="time" defaultValue={property?.checkinTime ?? "15:00"} />
        </div>
        <div>
          <label className="label" htmlFor="checkoutTime">Heure de départ</label>
          <input className="input" id="checkoutTime" name="checkoutTime" type="time" defaultValue={property?.checkoutTime ?? "11:00"} />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="defaultCleanerId">Agent de ménage habituel</label>
          <select className="input" id="defaultCleanerId" name="defaultCleanerId" defaultValue={property?.defaultCleanerId ?? ""}>
            <option value="">— Aucun (à assigner à chaque fois) —</option>
            {cleaners.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <p className="hint">Les nouveaux ménages de ce logement lui seront assignés automatiquement.</p>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="accessInfo">Accès au logement</label>
          <textarea className="input min-h-24" id="accessInfo" name="accessInfo" defaultValue={property?.accessInfo} placeholder="Code de la boîte à clés, étage, Wi-Fi, parking…" />
          <p className="hint">Visible par l&apos;agent assigné au ménage.</p>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="notes">Consignes de ménage</label>
          <textarea className="input min-h-24" id="notes" name="notes" defaultValue={property?.notes} placeholder="Où se trouve le linge propre, produits à utiliser…" />
        </div>
      </div>
      <SubmitButton>{submitLabel}</SubmitButton>
    </ActionForm>
  );
}
