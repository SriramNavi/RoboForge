"use client";

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cardHover, fadeUp } from "@/lib/motion";

export function FeatureCard({ icon: Icon, title, description }: { icon: LucideIcon; title: string; description: string }) {
  return (
    <motion.div variants={fadeUp} whileHover={cardHover} className="h-full">
      <Card className="feature-card group h-full overflow-hidden">
        <CardContent className="relative p-6">
          <div className="circuit-corner" />
          <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-md border border-primary/20 bg-primary/10 text-primary transition group-hover:shadow-[0_0_24px_rgba(245,158,11,0.24)]">
            <Icon className="h-5 w-5" />
          </div>
          <h3 className="font-display text-lg font-semibold">{title}</h3>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
        </CardContent>
      </Card>
    </motion.div>
  );
}
