import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";

export default async function Page() {
  // Next dev advertises both localhost and LAN links. Sign in on the configured host.
  if (process.env.NODE_ENV === "development" && process.env.APP_ORIGIN) {
    const origin = URL.parse(process.env.APP_ORIGIN);
    if (
      origin &&
      ["http:", "https:"].includes(origin.protocol) &&
      (await headers()).get("host") !== origin.host
    ) {
      redirect(new URL("/admin/login", origin.origin).href);
    }
  }
  return <AuthForm action="login" />;
}
