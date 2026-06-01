import { AuthForm } from "@/components/auth-form";

export default function RegisterPage() {
  return (
    <section className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-7xl items-center px-4 py-16 sm:px-6 lg:px-8">
      <AuthForm mode="register" />
    </section>
  );
}
