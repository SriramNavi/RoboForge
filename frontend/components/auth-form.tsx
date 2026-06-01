"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";
import { toast } from "@/lib/toast";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { login, register } = useAuth();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const isRegister = mode === "register";

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!form.email.includes("@")) return toast({ title: "Enter a valid email", variant: "error" });
    if (form.password.length < 8) return toast({ title: "Password must be at least 8 characters", variant: "error" });
    if (isRegister && form.password !== form.confirmPassword) return toast({ title: "Passwords do not match", variant: "error" });

    setLoading(true);
    try {
      if (isRegister) await register(form.name, form.email, form.password);
      else await login(form.email, form.password);
      toast({ title: isRegister ? "Account created" : "Logged in", description: "Redirecting to your dashboard." });
      router.push("/dashboard");
    } catch (error) {
      toast({ title: "Authentication failed", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="mx-auto w-full max-w-md lab-panel">
      <CardContent className="p-6">
        <h1 className="font-display text-3xl font-semibold">{isRegister ? "Create your RoboForge account" : "Welcome back"}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {isRegister ? "Start with free preview lessons and unlock premium builds when ready." : "Continue your robotics build workflow."}
        </p>
        <form onSubmit={submit} className="mt-6 grid gap-4">
          {isRegister ? (
            <Input placeholder="Name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required minLength={2} />
          ) : null}
          <Input placeholder="Email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
          <Input placeholder="Password" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required minLength={8} />
          {isRegister ? (
            <Input placeholder="Confirm password" type="password" value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} required minLength={8} />
          ) : null}
          <Button type="submit" disabled={loading}>
            {loading ? "Please wait..." : isRegister ? "Register" : "Login"}
          </Button>
        </form>
        <p className="mt-5 text-sm text-muted-foreground">
          {isRegister ? "Already have an account?" : "New to RoboForge?"}{" "}
          <Link className="text-primary hover:underline" href={isRegister ? "/login" : "/register"}>
            {isRegister ? "Login" : "Create account"}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
