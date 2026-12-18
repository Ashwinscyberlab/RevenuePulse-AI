import { redirect } from "next/navigation";
import { getAuthenticatedSession } from "@/lib/serverAuth";
import Home from "@/components/Home";

// Guard reads the session cookie at request time, so this route blocks during render.
export const instant = false;

export default async function DashboardPage() {
  const session = await getAuthenticatedSession();
  if (!session) redirect("/login");
  return (
    <Home
      initialUser={{
        name: session.name,
        email: session.email,
      }}
    />
  );
}
