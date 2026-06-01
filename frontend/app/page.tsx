"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpenCheck,
  Bot,
  Boxes,
  BrainCircuit,
  Cpu,
  Download,
  Factory,
  Gauge,
  GraduationCap,
  Route,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import { FeatureCard } from "@/components/feature-card";
import { HeroSection } from "@/components/hero-section";
import { PricingCard } from "@/components/pricing-card";
import { WaitlistSection } from "@/components/waitlist-section";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cardHover, fadeUp, scaleIn, slideInLeft, slideInRight, staggerContainer } from "@/lib/motion";

const buildOutcomes = [
  ["Working 2-DOF robot arm", "Assemble a base and elbow mechanism that can move through commanded positions."],
  ["Servo control system", "Wire power, signal, and control logic with a practical debugging workflow."],
  ["Kinematics solver", "Connect geometry to code so target coordinates become joint angles."],
  ["CAD assembly", "Use provided files and notes to understand the mechanical structure before building."],
  ["Final integration workflow", "Bring mechanics, electronics, and software together without treating them as separate topics."],
];

const features = [
  { icon: Wrench, title: "Project-based learning", description: "Every course moves toward a real build with parts, tests, integration checkpoints, and debugging habits." },
  { icon: Boxes, title: "Simulation-first workflow", description: "Understand motion, geometry, and control assumptions before risking hardware damage." },
  { icon: Cpu, title: "Hardware plus software", description: "Mechanics, electronics, embedded logic, Python, and control are taught as one connected system." },
  { icon: Download, title: "Project files included", description: "Use CAD files, servo code, wiring notes, kinematics sheets, and build resources." },
  { icon: Route, title: "Beginner to advanced roadmap", description: "Move from first robot joints toward ROS 2, Gazebo, mobile robots, and quadruped systems." },
  { icon: BrainCircuit, title: "Future AI Tutor", description: "A robotics doubt solver is planned for guided debugging and concept support." },
];

const difference = [
  ["Not just theory", "Concepts are introduced because the build needs them, not as disconnected lectures."],
  ["Build-first learning", "Lessons move from physical joint behavior to wiring, code, control, and verification."],
  ["Real engineering workflow", "You learn how to test, observe, adjust, and debug when the robot behaves differently from the model."],
  ["Simulation + hardware mindset", "Understand motion before touching hardware, then validate assumptions on the real system."],
  ["Founder-led instruction", "Built from robotics project experience rather than generic slide-based content."],
];

const roadmap = ["Beginner Robotics", "Embedded Systems", "Robot Arm Control", "ROS 2 + Gazebo", "Mobile Robots", "Robot Dog / Quadruped Systems"];

const socialProof = [
  "Early access learners coming soon",
  "Built from real robotics project experience",
  "Designed for students, makers, and engineers",
];

export default function HomePage() {
  return (
    <>
      <HeroSection />

      <motion.section
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.3 }}
        className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <div className="section-glow left-8 top-8" />
        <motion.div variants={fadeUp} className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">The problem</p>
          <h2 className="mt-3 font-display text-4xl font-semibold text-balance">
            Most robotics courses teach isolated theory. RoboForge teaches the build workflow.
          </h2>
          <p className="mt-5 text-lg leading-8 text-muted-foreground">
            Real robotics is a chain of mechanical choices, wiring discipline, control assumptions, code, testing, and debugging. RoboForge keeps those pieces connected from the first lesson.
          </p>
        </motion.div>
        <motion.div variants={staggerContainer} className="mt-10 grid gap-4 md:grid-cols-3">
          {socialProof.map((item) => (
            <motion.div key={item} variants={fadeUp} whileHover={cardHover}>
              <Card className="feature-card h-full">
                <CardContent className="flex items-start gap-3 p-5">
                  <ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-primary" />
                  <p className="text-sm font-medium leading-6 text-foreground/90">{item}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </motion.section>

      <section className="relative overflow-hidden border-y border-white/10 bg-black/20">
        <div className="section-glow right-0 top-10" />
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
            className="mb-10 flex items-end justify-between gap-6"
          >
            <motion.div variants={fadeUp}>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">What you will build</p>
              <h2 className="mt-3 font-display text-4xl font-semibold">Your first complete robot arm system</h2>
            </motion.div>
            <motion.div variants={fadeUp}>
              <Button asChild variant="outline" className="hidden sm:inline-flex hover:shadow-[0_0_24px_rgba(245,158,11,0.18)]">
                <Link href="/courses/build-2dof-robot-arm">View Course Curriculum</Link>
              </Button>
            </motion.div>
          </motion.div>
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.18 }}
            className="grid gap-5 md:grid-cols-2 lg:grid-cols-5"
          >
            {buildOutcomes.map(([title, description], index) => (
              <motion.div key={title} variants={fadeUp} whileHover={cardHover}>
                <Card className="feature-card h-full">
                  <CardContent className="p-5">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">0{index + 1}</p>
                    <h3 className="mt-4 font-display text-lg font-semibold">{title}</h3>
                    <p className="mt-3 text-sm leading-6 text-muted-foreground">{description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <section className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
          <motion.div
            variants={slideInLeft}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            className="lg:sticky lg:top-24"
          >
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Why RoboForge is different</p>
            <h2 className="mt-3 font-display text-4xl font-semibold text-balance">Robotics learning for people who want to build, not memorize.</h2>
            <p className="mt-5 text-muted-foreground">
              The platform is designed around practical constraints: torque, wiring, mechanical play, coordinate frames, power limits, and the debugging that happens when a robot leaves the diagram.
            </p>
          </motion.div>
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="grid gap-4 sm:grid-cols-2"
          >
            {difference.map(([title, description]) => (
              <motion.div key={title} variants={fadeUp} whileHover={cardHover}>
                <Card className="feature-card h-full">
                  <CardContent className="p-5">
                    <Sparkles className="h-5 w-5 text-primary" />
                    <h3 className="mt-4 font-display text-xl font-semibold">{title}</h3>
                    <p className="mt-3 text-sm leading-6 text-muted-foreground">{description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <section className="relative overflow-hidden border-y border-white/10 bg-black/20">
        <div className="section-glow right-0 top-10" />
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
            className="mb-10 flex items-end justify-between gap-6"
          >
            <motion.div variants={fadeUp}>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Platform features</p>
              <h2 className="mt-3 font-display text-4xl font-semibold">Built for practical robotics learning</h2>
            </motion.div>
            <motion.div variants={fadeUp}>
              <Button asChild variant="outline" className="hidden sm:inline-flex hover:shadow-[0_0_24px_rgba(245,158,11,0.18)]">
                <Link href="/courses">View Courses</Link>
              </Button>
            </motion.div>
          </motion.div>
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {features.map((feature) => <FeatureCard key={feature.title} {...feature} />)}
          </motion.div>
        </div>
      </section>

      <motion.section
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.25 }}
        className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <div className="section-glow left-1/2 top-20" />
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <motion.div variants={slideInLeft}>
            <Badge variant="blue">Flagship early access</Badge>
            <h2 className="mt-4 font-display text-4xl font-semibold">Build a 2-DOF Robot Arm from Scratch</h2>
            <p className="mt-5 text-lg leading-8 text-muted-foreground">
              Start with robot arm fundamentals, design the structure, wire servos safely, control motion from Python, and finish with forward and inverse kinematics.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Button asChild className="hover:shadow-[0_0_28px_rgba(245,158,11,0.28)]">
                <Link href="/courses/build-2dof-robot-arm">
                  Unlock Full Robot Arm Build
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/courses/build-2dof-robot-arm">View Course Curriculum</Link>
              </Button>
            </div>
          </motion.div>
          <motion.div variants={slideInRight} whileHover={cardHover}>
            <Card className="featured-course-card overflow-hidden">
              <CardContent className="p-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  {["Mechanical design", "Servo electronics", "Python control", "Forward kinematics", "Inverse kinematics", "Final integration"].map((item) => (
                    <div key={item} className="rounded-md border border-white/10 bg-white/[0.03] p-4">
                      <BookOpenCheck className="mb-3 h-5 w-5 text-primary" />
                      <p className="font-semibold">{item}</p>
                      <div className="mt-4 h-1 rounded-full bg-muted">
                        <div className="progress-sweep h-1 rounded-full bg-primary/80" />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </motion.section>

      <section className="relative overflow-hidden border-y border-white/10 bg-black/20">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <motion.p variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">
            Robotics roadmap
          </motion.p>
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="roadmap-line mt-8 grid gap-4 md:grid-cols-3"
          >
            {roadmap.map((step, index) => (
              <motion.div key={step} variants={fadeUp} whileHover={cardHover} className="roadmap-item rounded-lg border bg-card/70 p-5">
                <span className="roadmap-node" />
                <p className="text-sm text-primary">0{index + 1}</p>
                <p className="mt-2 font-display text-xl font-semibold">{step}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      <motion.section
        variants={staggerContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.25 }}
        className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <motion.div variants={fadeUp} className="mb-10">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Pricing</p>
          <h2 className="mt-3 font-display text-4xl font-semibold">Freemium access for serious learners</h2>
          <p className="mt-3 max-w-2xl text-muted-foreground">Early access pricing for the first launch phase.</p>
        </motion.div>
        <motion.div variants={staggerContainer} className="grid gap-5 md:grid-cols-3">
          <PricingCard
            title="Free Access"
            price="INR 0"
            cta="Start Free"
            href="/register"
            items={["Preview lessons", "Course roadmap", "Selected diagrams", "Basic progress dashboard"]}
          />
          <PricingCard
            title="Full Robot Arm Build"
            price="INR 799"
            cta="Unlock Full Build"
            href="/courses/build-2dof-robot-arm"
            highlighted
            badge="Recommended / Early Access"
            note="Lifetime access to this course after verified Razorpay payment."
            items={["Full premium lessons", "Complete CAD + code files", "Kinematics notes", "Wiring and integration workflow", "Lifetime access to this course"]}
          />
          <PricingCard
            title="Premium Mentorship"
            price="Coming Soon"
            cta="Join Waitlist"
            href="#waitlist"
            items={["Project review", "Debugging sessions", "Career roadmap", "Advanced builds"]}
          />
        </motion.div>
      </motion.section>

      <section className="relative overflow-hidden border-y border-white/10 bg-black/20">
        <div className="section-glow right-24 top-12" />
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-20 sm:px-6 lg:grid-cols-[0.7fr_1fr] lg:px-8">
          <motion.div variants={scaleIn} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.3 }} whileHover={cardHover}>
            <Card className="feature-card h-full">
              <CardContent className="p-6">
                <Bot className="h-10 w-10 text-primary" />
                <h2 className="mt-5 font-display text-3xl font-semibold">Learn from real builds, not generic slides.</h2>
                <p className="mt-4 leading-8 text-muted-foreground">
                  RoboForge is founder-led by a robotics engineer with experience across manipulators, tethered drones, underwater gliders, embedded systems, controls, simulation, and hardware integration.
                </p>
                <Button asChild className="mt-6">
                  <Link href="/courses">Start Learning Free</Link>
                </Button>
              </CardContent>
            </Card>
          </motion.div>
          <motion.div variants={slideInRight} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.3 }}>
            <Accordion type="single" collapsible className="rounded-lg border bg-card/70 px-4 shadow-[0_0_34px_rgba(15,23,42,0.32)]">
              {[
                ["Do I need robotics experience?", "No. The first course starts from joints, links, servo basics, and safe testing."],
                ["Are lessons only theory?", "No. Lessons are tied to a build workflow and include practical engineering checkpoints."],
                ["How are premium lessons unlocked?", "Only after backend Razorpay signature verification creates a successful purchase."],
                ["Can I download files?", "Yes. Free resources are open and premium resources require purchase or admin access."],
              ].map(([question, answer]) => (
                <AccordionItem key={question} value={question}>
                  <AccordionTrigger>{question}</AccordionTrigger>
                  <AccordionContent><p className="text-muted-foreground">{answer}</p></AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </motion.div>
        </div>
      </section>

      <section id="waitlist" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <WaitlistSection />
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            [Factory, "Built from real robotics engineering experience"],
            [Gauge, "No fake theory-only learning"],
            [GraduationCap, "Beginner-friendly pathway"],
          ].map(([Icon, text]) => (
            <Card key={text as string} className="lab-panel">
              <CardContent className="flex items-center gap-3 p-5">
                <Icon className="h-5 w-5 text-primary" />
                <p className="text-sm font-medium">{text as string}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </>
  );
}
