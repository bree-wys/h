import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

async function RedirectByRole(): Promise<null> {
  const user = await getCurrentUser();
  if (!user) redirect("/connexion");
  redirect(user.role === "admin" ? "/tableau-de-bord" : "/missions");
}

export default function Home() {
  return (
    <Suspense fallback={null}>
      <RedirectByRole />
    </Suspense>
  );
}
