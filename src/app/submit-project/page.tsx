"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Shield, AlertCircle, Send } from "lucide-react";
import { Button, Card } from "@/components/ui/primitives";
import { useToast } from "@/components/providers/app-providers";
import type { CategoryDTO, NetworkDTO } from "@/types";

export default function SubmitProjectPage() {
  const { toast } = useToast();
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [networks, setNetworks] = useState<NetworkDTO[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const [form, setForm] = useState({
    projectName: "",
    logoUrl: "",
    tagline: "",
    description: "",
    website: "",
    documentationUrl: "",
    twitterUrl: "",
    discordUrl: "",
    telegramUrl: "",
    githubUrl: "",
    categoryId: "",
    networkId: "",
    contractAddressesText: "",
    contactEmail: "",
    auditLinksText: "",
  });

  useEffect(() => {
    fetch("/api/projects?limit=1")
      .then((r) => r.json())
      .then((json) => {
        const cats: CategoryDTO[] = json.filters?.categories ?? [];
        const nets: NetworkDTO[] = json.filters?.networks ?? [];
        setCategories(cats);
        setNetworks(nets);
        setForm((prev) => ({
          ...prev,
          categoryId: prev.categoryId || cats[0]?.id || "",
          networkId: prev.networkId || nets[0]?.id || "",
        }));
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFieldErrors({});
    setFormError(null);

    const contractAddresses = form.contractAddressesText
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const auditLinks = form.auditLinksText
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const res = await fetch("/api/projects/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectName: form.projectName,
          logoUrl: form.logoUrl || undefined,
          tagline: form.tagline,
          description: form.description,
          website: form.website,
          documentationUrl: form.documentationUrl || undefined,
          twitterUrl: form.twitterUrl || undefined,
          discordUrl: form.discordUrl || undefined,
          telegramUrl: form.telegramUrl || undefined,
          githubUrl: form.githubUrl || undefined,
          categoryId: form.categoryId,
          networkId: form.networkId,
          contractAddresses,
          contactEmail: form.contactEmail,
          auditLinks,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error || "Please check your submission fields.");
        if (json.issues) setFieldErrors(json.issues);
        return;
      }

      setSubmittedId(json.data.id);
      toast({
        title: "Project submitted for review",
        description: "Moderators will review your submission before publication.",
        variant: "success",
      });
    } catch {
      setFormError("Network error submitting project. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedId) {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <Card className="p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success/15 text-success">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-text-primary">Submission Received</h1>
          <p className="text-sm text-text-secondary max-w-md mx-auto">
            Thank you for submitting <strong className="text-text-primary">{form.projectName}</strong>.
            Your submission is marked as <strong>Pending Review</strong> and will not appear in the
            public directory until approved by a moderator.
          </p>
          <p className="text-xs font-mono text-text-secondary">
            Reference ID: {submittedId}
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Link href="/projects">
              <Button variant="primary">Browse Projects</Button>
            </Link>
            <Button
              variant="outline"
              onClick={() => {
                setSubmittedId(null);
                setForm((f) => ({
                  ...f,
                  projectName: "",
                  tagline: "",
                  description: "",
                  website: "",
                  contractAddressesText: "",
                  auditLinksText: "",
                }));
              }}
            >
              Submit Another
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const inputCls =
    "w-full rounded-lg border border-border bg-bg-secondary px-3 py-2 text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-brand";

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          Submit an Avalanche Project
        </h1>
        <p className="text-sm text-text-secondary">
          List your dApp, protocol, game, or infrastructure tool on Avax Discovery. All submissions
          undergo manual review and are never automatically marked as verified.
        </p>
      </div>

      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          {formError && (
            <div className="rounded-xl border border-danger/40 bg-danger/10 p-3.5 text-xs text-danger flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-text-primary">
                Project Name <span className="text-brand">*</span>
              </label>
              <input
                required
                value={form.projectName}
                onChange={(e) => setForm({ ...form, projectName: e.target.value })}
                placeholder="e.g. SnowSwap Protocol"
                className={inputCls}
              />
              {fieldErrors.projectName && (
                <p className="text-xs text-danger">{fieldErrors.projectName[0]}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-text-primary">
                Founder / Contact Email <span className="text-brand">*</span>
              </label>
              <input
                required
                type="email"
                value={form.contactEmail}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                placeholder="team@project.xyz"
                className={inputCls}
              />
              {fieldErrors.contactEmail && (
                <p className="text-xs text-danger">{fieldErrors.contactEmail[0]}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-text-primary">
                Category <span className="text-brand">*</span>
              </label>
              <select
                required
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className={inputCls}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-text-primary">
                Primary Network <span className="text-brand">*</span>
              </label>
              <select
                required
                value={form.networkId}
                onChange={(e) => setForm({ ...form, networkId: e.target.value })}
                className={inputCls}
              >
                {networks.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name} (Chain {n.chainId})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-text-primary">
              Short Description / Tagline <span className="text-brand">*</span>
            </label>
            <input
              required
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              placeholder="Concise one-line summary (10–160 characters)"
              className={inputCls}
            />
            {fieldErrors.tagline && (
              <p className="text-xs text-danger">{fieldErrors.tagline[0]}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-text-primary">
              Detailed Description <span className="text-brand">*</span>
            </label>
            <textarea
              required
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Explain what your project does on Avalanche, its architecture, and key features (minimum 30 characters)..."
              className={inputCls}
            />
            {fieldErrors.description && (
              <p className="text-xs text-danger">{fieldErrors.description[0]}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-text-primary">
                Official Website (https://) <span className="text-brand">*</span>
              </label>
              <input
                required
                type="url"
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                placeholder="https://yourproject.xyz"
                className={inputCls}
              />
              {fieldErrors.website && (
                <p className="text-xs text-danger">{fieldErrors.website[0]}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-text-primary">
                Project Logo URL (optional, https://)
              </label>
              <input
                type="url"
                value={form.logoUrl}
                onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                placeholder="https://yourproject.xyz/logo.png"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-text-primary">Documentation URL</label>
              <input
                type="url"
                value={form.documentationUrl}
                onChange={(e) => setForm({ ...form, documentationUrl: e.target.value })}
                placeholder="https://docs.yourproject.xyz"
                className={inputCls}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-text-primary">GitHub URL</label>
              <input
                type="url"
                value={form.githubUrl}
                onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
                placeholder="https://github.com/org/repo"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-text-primary">Twitter / X URL</label>
              <input
                type="url"
                value={form.twitterUrl}
                onChange={(e) => setForm({ ...form, twitterUrl: e.target.value })}
                placeholder="https://x.com/handle"
                className={inputCls}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-text-primary">Discord URL</label>
              <input
                type="url"
                value={form.discordUrl}
                onChange={(e) => setForm({ ...form, discordUrl: e.target.value })}
                placeholder="https://discord.gg/invite"
                className={inputCls}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-text-primary">Telegram URL</label>
              <input
                type="url"
                value={form.telegramUrl}
                onChange={(e) => setForm({ ...form, telegramUrl: e.target.value })}
                placeholder="https://t.me/channel"
                className={inputCls}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-text-primary">
              Smart Contract Addresses (optional, one per line or comma-separated)
            </label>
            <textarea
              rows={2}
              value={form.contractAddressesText}
              onChange={(e) => setForm({ ...form, contractAddressesText: e.target.value })}
              placeholder="0xB31f66AA3C1e785363f0875A1B74E27b85FD66c7"
              className={`${inputCls} font-mono text-xs`}
            />
            {fieldErrors.contractAddresses && (
              <p className="text-xs text-danger">{fieldErrors.contractAddresses[0]}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-text-primary">
              Audit Links (optional, https:// URLs one per line)
            </label>
            <textarea
              rows={2}
              value={form.auditLinksText}
              onChange={(e) => setForm({ ...form, auditLinksText: e.target.value })}
              placeholder="https://auditor.example/report.pdf"
              className={inputCls}
            />
          </div>

          <div className="rounded-xl border border-border bg-bg-elevated p-3.5 text-xs text-text-secondary flex items-start gap-2.5">
            <Shield className="h-4 w-4 text-brand shrink-0 mt-0.5" />
            <p>
              All URLs must use HTTPS. Submissions enter a moderation queue as{" "}
              <strong className="text-text-primary">Pending Review</strong>. Approved entries begin
              with <strong className="text-text-primary">Listed</strong> status until official links
              and contracts are independently checked.
            </p>
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="primary" size="lg" disabled={submitting}>
              <Send className="h-4 w-4" />
              {submitting ? "Submitting..." : "Submit for Review"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
