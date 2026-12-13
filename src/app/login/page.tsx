import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { LoginForm } from "@/components/login-form";

export const instant = false;

export default async function LoginPage() {
  if (await getSession()) redirect("/dashboard");
  return (
    <main className="flex min-h-svh items-center justify-center px-5 py-10">
      <section className="w-full max-w-sm" aria-labelledby="login-title">
        <h1 id="login-title" className="mb-8 text-2xl font-semibold text-center">Project Zomboid Online Server</h1>
        <LoginForm />
      </section>
    </main>
  );
}
