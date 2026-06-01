"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Award, CheckCircle2, ShieldAlert } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import type { Certificate } from "@/types";

export default function CertificateVerificationPage() {
  const params = useParams<{ certificateId: string }>();
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        setCertificate(await api.verifyCertificate(params.certificateId));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Certificate could not be verified");
      }
    }
    void load();
  }, [params.certificateId]);

  return (
    <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <Card className={certificate?.is_revoked ? "border-destructive/40 bg-destructive/10" : "recommended-card"}>
        <CardContent className="p-8 text-center">
          {error ? (
            <>
              <ShieldAlert className="mx-auto h-12 w-12 text-destructive" />
              <h1 className="mt-5 font-display text-3xl font-semibold">Certificate not verified</h1>
              <p className="mt-3 text-muted-foreground">{error}</p>
            </>
          ) : certificate ? (
            <>
              <Award className="mx-auto h-14 w-14 text-primary" />
              <Badge className="mt-5" variant={certificate.is_revoked ? "outline" : "default"}>
                {certificate.is_revoked ? "Revoked" : "Verified"}
              </Badge>
              <h1 className="mt-5 font-display text-4xl font-semibold">Certificate of Completion</h1>
              <p className="mt-4 text-muted-foreground">Issued to</p>
              <p className="mt-2 font-display text-3xl font-semibold text-primary">{certificate.user_name_snapshot}</p>
              <p className="mt-4 text-muted-foreground">For completing</p>
              <p className="mt-2 text-xl font-semibold">{certificate.course_title_snapshot}</p>
              <div className="mt-8 grid gap-3 rounded-lg border border-white/10 bg-black/30 p-5 text-left text-sm md:grid-cols-2">
                <p><span className="text-muted-foreground">Certificate ID:</span> {certificate.certificate_uid}</p>
                <p><span className="text-muted-foreground">Issued:</span> {new Date(certificate.issued_at).toLocaleDateString()}</p>
                <p><span className="text-muted-foreground">Completion:</span> {certificate.completion_percentage}%</p>
                <p className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" /> Public verification active</p>
              </div>
              {certificate.revoked_reason ? <p className="mt-4 text-sm text-destructive">{certificate.revoked_reason}</p> : null}
            </>
          ) : (
            <p className="text-muted-foreground">Verifying certificate...</p>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
