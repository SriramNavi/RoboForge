"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, CircuitBoard, PlayCircle, ShieldCheck } from "lucide-react";
import { AnimatedRobotArmSimulator } from "@/components/landing/AnimatedRobotArmSimulator";
import { Button } from "@/components/ui/button";
import { fadeUp, slideInRight, staggerContainer } from "@/lib/motion";

const trustChips = ["Project-based", "Simulation-first", "CAD + Code", "Beginner friendly"];
const metrics = [
  ["1", "flagship course"],
  ["15+", "build lessons"],
  ["CAD", "code included"],
  ["INR 799", "early access"],
];

export function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-white/10">
      <div className="absolute left-1/2 top-1/2 h-[34rem] w-[34rem] -translate-y-1/2 rounded-full bg-primary/10 blur-3xl" />
      <div className="absolute right-0 top-24 h-[28rem] w-[28rem] rounded-full bg-sky-400/10 blur-3xl" />
      <div className="circuit-accent left-[7%] top-[24%]" />
      <div className="circuit-accent circuit-accent-blue right-[12%] top-[18%]" />
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.03fr_0.97fr] lg:px-8">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.45 }}
          className="max-w-3xl"
        >
          <motion.div
            variants={fadeUp}
            className="mb-5 inline-flex items-center gap-2 rounded-md border border-primary/30 bg-primary/10 px-3 py-1 text-sm text-primary shadow-[0_0_24px_rgba(245,158,11,0.12)]"
          >
            <CircuitBoard className="h-4 w-4" />
            Project-based robotics academy
          </motion.div>
          <motion.h1 variants={fadeUp} className="font-display text-5xl font-semibold tracking-normal text-balance sm:text-6xl lg:text-7xl">
            Build Real Robots From Scratch
          </motion.h1>
          <motion.p variants={fadeUp} className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">
            Master robotics through real project-based courses covering mechanics, electronics, embedded systems, control, ROS 2, simulation, and AI.
          </motion.p>
          <motion.div variants={fadeUp} className="mt-6 flex flex-wrap gap-2">
            {trustChips.map((chip) => (
              <span key={chip} className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                {chip}
              </span>
            ))}
          </motion.div>
          <motion.div variants={fadeUp} className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" className="shadow-[0_0_28px_rgba(245,158,11,0.22)] hover:shadow-[0_0_38px_rgba(245,158,11,0.34)]">
              <Link href="/register">
                Start Learning Free
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/courses">
                <PlayCircle className="h-4 w-4" />
                View Courses
              </Link>
            </Button>
          </motion.div>
          <motion.div variants={fadeUp} className="mt-8 grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
            {metrics.map(([value, label]) => (
              <div key={label} className="rounded-lg border border-white/10 bg-black/30 p-3 shadow-[0_0_24px_rgba(0,0,0,0.22)]">
                <p className="font-display text-xl font-semibold text-primary">{value}</p>
                <p className="mt-1 text-xs text-muted-foreground">{label}</p>
              </div>
            ))}
          </motion.div>
        </motion.div>
        <motion.div
          variants={slideInRight}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.35 }}
          className="relative min-h-[430px] w-full"
        >
          <div className="absolute -inset-10 rounded-full bg-[radial-gradient(circle,rgba(245,158,11,0.2),transparent_60%)] blur-2xl" />
          <AnimatedRobotArmSimulator />
        </motion.div>
      </div>
    </section>
  );
}
