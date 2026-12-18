import { redirect } from "next/navigation";
import { getAuthenticatedSession } from "@/lib/serverAuth";

// Guard reads the session cookie at request time, so this route blocks during render.
export const instant = false;

export default async function RootPage() {
  const session = await getAuthenticatedSession();
  redirect(session ? "/dashboard" : "/login");
}
