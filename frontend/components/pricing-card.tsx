"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cardHover, fadeUp } from "@/lib/motion";

export function PricingCard({
  title,
  price,
  items,
  cta,
  highlighted,
  badge,
  note,
  href,
}: {
  title: string;
  price: string;
  items: string[];
  cta: string;
  highlighted?: boolean;
  badge?: string;
  note?: string;
  href?: string;
}) {
  return (
    <motion.div variants={fadeUp} whileHover={cardHover} className="h-full">
      <Card className={highlighted ? "recommended-card h-full overflow-hidden" : "feature-card h-full overflow-hidden"}>
        <CardContent className="relative p-6">
          {highlighted || badge ? (
            <div className="mb-4 inline-flex rounded-md border border-primary/40 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
              {badge ?? "Recommended"}
            </div>
          ) : null}
          <h3 className="font-display text-xl font-semibold">{title}</h3>
          <p className="mt-3 font-display text-3xl font-semibold">{price}</p>
          <ul className="mt-5 grid gap-3 text-sm text-muted-foreground">
            {items.map((item) => (
              <li key={item} className="flex gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                {item}
              </li>
            ))}
          </ul>
          {note ? <p className="mt-5 text-xs leading-5 text-muted-foreground">{note}</p> : null}
          {href ? (
            <Button asChild className="mt-6 w-full hover:shadow-[0_0_24px_rgba(245,158,11,0.3)]" variant={highlighted ? "default" : "outline"}>
              <Link href={href}>{cta}</Link>
            </Button>
          ) : (
            <Button className="mt-6 w-full hover:shadow-[0_0_24px_rgba(245,158,11,0.3)]" variant={highlighted ? "default" : "outline"}>
              {cta}
            </Button>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
