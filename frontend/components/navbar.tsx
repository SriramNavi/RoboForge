"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Bell, BookOpen, LayoutDashboard, LogOut, Menu, Shield, User, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Home" },
  { href: "/courses", label: "Courses" },
  { href: "/labs", label: "Labs" },
  { href: "/dashboard", label: "Dashboard" },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, logout, loading } = useAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    async function loadNotifications() {
      if (!user) {
        setUnread(0);
        return;
      }
      try {
        const notifications = await api.notifications();
        setUnread(notifications.filter((item) => !item.is_read).length);
      } catch {
        setUnread(0);
      }
    }
    void loadNotifications();
  }, [user]);

  const nav = (
    <>
      {links.map((link) => (
        <NavLink
          key={link.href}
          href={link.href}
          active={pathname === link.href}
        >
          {link.label}
        </NavLink>
      ))}
      {user?.role === "ADMIN" ? (
        <NavLink href="/admin" active={pathname.startsWith("/admin")}>
          Admin
        </NavLink>
      ) : null}
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="group flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-glow transition duration-300 group-hover:rotate-6 group-hover:scale-105 group-hover:shadow-[0_0_34px_rgba(245,158,11,0.36)]">
            <Wrench className="h-5 w-5" />
          </span>
          <span className="font-display text-lg font-semibold tracking-normal">RoboForge</span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex">{nav}</nav>

        <div className="hidden items-center gap-2 md:flex">
          {!loading && user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <User className="h-4 w-4" />
                  {user.name}
                  <span className="relative ml-1">
                    <Bell className="h-4 w-4" />
                    {unread ? <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-primary shadow-[0_0_10px_rgba(245,158,11,0.7)]" /> : null}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild>
                  <Link href="/profile">
                    <User className="mr-2 h-4 w-4" />
                    Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/dashboard">
                    <LayoutDashboard className="mr-2 h-4 w-4" />
                    Dashboard
                  </Link>
                </DropdownMenuItem>
                {user.role === "ADMIN" ? (
                  <DropdownMenuItem asChild>
                    <Link href="/admin">
                      <Shield className="mr-2 h-4 w-4" />
                      Admin
                    </Link>
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuItem onClick={logout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/login">Login</Link>
              </Button>
              <Button asChild size="sm" className="hover:shadow-[0_0_28px_rgba(245,158,11,0.34)]">
                <Link href="/register">Start Free</Link>
              </Button>
            </>
          )}
        </div>

        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="md:hidden" aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent>
            <div className="mt-8 flex flex-col gap-5">
              <Link href="/" className="flex items-center gap-2 font-display text-lg font-semibold">
                <BookOpen className="h-5 w-5 text-primary" />
                RoboForge
              </Link>
              <nav className="flex flex-col gap-4">{nav}</nav>
              <div className="border-t pt-4">
                {user ? (
                  <Button variant="outline" className="w-full justify-start" onClick={logout}>
                    <LogOut className="h-4 w-4" />
                    Logout
                  </Button>
                ) : (
                  <div className="grid gap-2">
                    <Button asChild className="hover:shadow-[0_0_28px_rgba(245,158,11,0.34)]">
                      <Link href="/register">Start Free</Link>
                    </Button>
                    <Button asChild variant="outline">
                      <Link href="/login">Login</Link>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}

function NavLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "relative inline-flex w-fit py-1 text-sm text-muted-foreground transition hover:text-foreground",
        active && "text-primary",
      )}
    >
      {children}
      {active ? (
        <motion.span
          layoutId="navbar-active-underline"
          className="absolute inset-x-0 -bottom-1 h-px rounded-full bg-primary shadow-[0_0_12px_rgba(245,158,11,0.8)]"
          transition={{ type: "spring", stiffness: 420, damping: 32 }}
        />
      ) : null}
    </Link>
  );
}
