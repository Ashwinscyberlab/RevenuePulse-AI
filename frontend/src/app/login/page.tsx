import { redirect } from "next/navigation";
import { getAuthenticatedSession } from "@/lib/serverAuth";
import LoginPage from "@/components/LoginPage";

// Guard reads the session cookie at request time, so this route blocks during render.
export const instant = false;

export default async function LoginRoutePage() {
  const session = await getAuthenticatedSession();
  if (session) redirect("/dashboard");
  return <LoginPage />;
}
