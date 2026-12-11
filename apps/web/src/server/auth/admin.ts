import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { readSession, sessionCookie } from "./service";

export const requireAdmin = cache(async () => {
  const user = await readSession((await cookies()).get(sessionCookie)?.value);
  if (user?.role !== "ADMIN") redirect("/admin/login");
  return user;
});
