"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { toast } from "@/lib/toast";
import { cn, currencyInr } from "@/lib/utils";
import type { Course, CourseDetail } from "@/types";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export function PaymentButton({
  course,
  className,
  showCoupon,
}: {
  course: Course | CourseDetail;
  className?: string;
  showCoupon?: boolean;
}) {
  const [loading, setLoading] = useState(false);
  const [coupon, setCoupon] = useState("");
  const [couponMessage, setCouponMessage] = useState<string | null>(null);
  const [finalAmount, setFinalAmount] = useState<number | null>(null);
  const { user } = useAuth();
  const router = useRouter();

  async function validateCoupon() {
    if (!coupon.trim()) return;
    try {
      const result = await api.validateCoupon({ course_id: course.id, code: coupon.trim() });
      setCouponMessage(result.message);
      setFinalAmount(result.final_amount_inr);
    } catch (error) {
      setCouponMessage(error instanceof Error ? error.message : "Coupon could not be validated");
      setFinalAmount(null);
    }
  }

  async function pay() {
    if (!user) {
      router.push(`/login?next=/courses/${course.slug}`);
      return;
    }
    setLoading(true);
    try {
      await loadRazorpayScript();
      const order = await api.createOrder(course.id, coupon.trim() || undefined);
      if (!window.Razorpay) throw new Error("Razorpay checkout did not load");
      const checkout = new window.Razorpay({
        key: order.key_id,
        amount: order.amount,
        currency: order.currency,
        name: "RoboForge",
        description: order.course_title,
        order_id: order.order_id,
        prefill: { name: user.name, email: user.email },
        theme: { color: "#f59e0b" },
        handler: async (response: Record<string, string>) => {
          try {
            await api.verifyPayment({
              course_id: course.id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            router.push(`/payment/success?course=${course.slug}`);
          } catch (error) {
            toast({ title: "Payment verification failed", description: error instanceof Error ? error.message : "Contact support.", variant: "error" });
            router.push(`/payment/failure?course=${course.slug}`);
          }
        },
        modal: {
          ondismiss: () => {
            router.push(`/payment/failure?course=${course.slug}`);
          },
        },
      });
      checkout.open();
    } catch (error) {
      toast({ title: "Unable to start payment", description: error instanceof Error ? error.message : "Try again.", variant: "error" });
    } finally {
      setLoading(false);
    }
  }

  if (course.purchased) {
    return (
      <Button className={className} onClick={() => router.push(`/courses/${course.slug}`)}>
        Continue Course
      </Button>
    );
  }

  return (
    <div className={cn("grid gap-3", className)}>
      {showCoupon ? (
        <div className="grid gap-2">
          <div className="flex gap-2">
            <Input placeholder="Coupon code" value={coupon} onChange={(event) => setCoupon(event.target.value.toUpperCase())} />
            <Button type="button" variant="outline" onClick={validateCoupon}>
              <Tag className="h-4 w-4" />
              Apply
            </Button>
          </div>
          {couponMessage ? (
            <p className="text-xs text-muted-foreground">
              {couponMessage}{finalAmount !== null ? ` - Payable ${currencyInr(finalAmount)}` : ""}
            </p>
          ) : null}
        </div>
      ) : null}
      <Button className="w-full hover:shadow-[0_0_24px_rgba(245,158,11,0.3)]" onClick={pay} disabled={loading}>
        <CreditCard className="h-4 w-4" />
        {loading ? "Opening checkout..." : `Buy Now ${currencyInr(finalAmount ?? course.price_inr)}`}
      </Button>
    </div>
  );
}

function loadRazorpayScript() {
  return new Promise<void>((resolve, reject) => {
    if (window.Razorpay) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load Razorpay checkout"));
    document.body.appendChild(script);
  });
}
