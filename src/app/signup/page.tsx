import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "../../components/AuthForm";
import { getViewer } from "../../lib/accounts";
import { safeNext } from "../../lib/viewer";

export const metadata: Metadata = { title: "Create account" };

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const nextPath = safeNext((await searchParams).next);
  const viewer = await getViewer();
  if (viewer) redirect(nextPath || (viewer.role === "admin" ? "/admin" : "/"));

  return (
    <div className="mx-auto max-w-md">
      <AuthForm mode="signup" nextPath={nextPath} />
    </div>
  );
}
