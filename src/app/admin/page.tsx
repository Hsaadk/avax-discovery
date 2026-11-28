"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  LogOut,
  Star,
  Lock,
  ExternalLink,
} from "lucide-react";
import {
  Button,
  Card,
  Badge,
  VerificationBadge,
  Skeleton,
} from "@/components/ui/primitives";
import { useToast } from "@/components/providers/app-providers";
import type { ProjectDTO, VerificationStatus } from "@/types";

interface SubmissionRow {
  id: string;
  projectName: string;
  tagline: string;
  description: string;
  website: string;
  contactEmail: string;
  submissionStatus: string;
  reviewNotes: string | null;
  submittedAt: string;
  category: { name: string };
  network: { name: string; chainId: number };
}

interface AuditLogRow {
  id: string;
  action: string;
  entityType: string;
  details: string | null;
  createdAt: string;
  adminUser: { email: string; displayName: string };
}

export default function AdminPage() {
  const { toast } = useToast();
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  const [email, setEmail] = useState("admin@avaxhub.local");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [submissions, setSubmissions] = useState<SubmissionRow[]>([]);
  const [projects, setProjects] = useState<ProjectDTO[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"submissions" | "projects" | "audit">("submissions");

  const loadDashboard = useCallback(async () => {
    setDataLoading(true);
    try {
      const res = await fetch("/api/admin/submissions");
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (res.ok) {
        const json = await res.json();
        setSubmissions(json.data.submissions ?? []);
        setProjects(json.data.projects ?? []);
        setAuditLogs(json.data.auditLogs ?? []);
      }
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/admin/auth/session")
      .then((r) => r.json())
      .then((j) => {
        if (j.authenticated) {
          setAuthenticated(true);
          setAdminEmail(j.user?.email ?? null);
          loadDashboard();
        }
      })
      .finally(() => setAuthChecked(true));
  }, [loadDashboard]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError(null);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setLoginError(json.error || "Invalid credentials.");
        return;
      }
      setAuthenticated(true);
      setAdminEmail(json.data.email);
      setPassword("");
      loadDashboard();
      toast({ title: "Signed in to Admin Portal", variant: "success" });
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    setAuthenticated(false);
    setAdminEmail(null);
    toast({ title: "Signed out", variant: "info" });
  };

  const approveSubmission = async (id: string) => {
    const res = await fetch(`/api/admin/projects/${id}/approve`, { method: "POST" });
    const json = await res.json();
    if (res.ok) {
      toast({ title: "Submission approved", description: json.message, variant: "success" });
      loadDashboard();
    } else {
      toast({ title: "Approval failed", description: json.error, variant: "error" });
    }
  };

  const rejectSubmission = async (id: string) => {
    const reason = window.prompt("Enter brief rejection reason:");
    if (!reason || reason.trim().length < 3) return;
    const res = await fetch(`/api/admin/projects/${id}/reject`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviewNotes: reason.trim() }),
    });
    if (res.ok) {
      toast({ title: "Submission rejected", variant: "info" });
      loadDashboard();
    }
  };

  const updateProject = async (
    id: string,
    patch: { featured?: boolean; verificationStatus?: VerificationStatus }
  ) => {
    const res = await fetch(`/api/admin/projects/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      toast({ title: "Project updated", variant: "success" });
      loadDashboard();
    }
  };

  if (!authChecked) {
    return <Skeleton className="h-64 w-full rounded-2xl" />;
  }

  if (!authenticated) {
    return (
      <div className="max-w-md mx-auto py-12">
        <Card className="p-6 space-y-5">
          <div className="space-y-1 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-brand/15 text-brand">
              <Lock className="h-5 w-5" />
            </div>
            <h1 className="text-xl font-bold text-text-primary">Admin Moderation Portal</h1>
            <p className="text-xs text-text-secondary">
              Server-side protected moderation dashboard for reviewing project submissions.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {loginError && (
              <div className="rounded-lg border border-danger/40 bg-danger/10 p-3 text-xs text-danger">
                {loginError}
              </div>
            )}
            <div className="space-y-1">
              <label className="text-xs font-medium text-text-primary">Admin Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-9 rounded-lg border border-border bg-bg-secondary px-3 text-sm text-text-primary focus:outline-none focus:border-brand"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-text-primary">Admin Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Configured in server ADMIN_PASSWORD"
                className="w-full h-9 rounded-lg border border-border bg-bg-secondary px-3 text-sm text-text-primary focus:outline-none focus:border-brand"
              />
            </div>
            <Button type="submit" variant="primary" className="w-full" disabled={loggingIn}>
              {loggingIn ? "Signing in..." : "Sign In"}
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  const pendingCount = submissions.filter((s) => s.submissionStatus === "PENDING").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-brand">
            <ShieldAlert className="h-4 w-4" />
            Protected Moderation Console
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Avax Discovery Admin</h1>
          <p className="text-xs text-text-secondary">Signed in as {adminEmail}</p>
        </div>
        <Button variant="outline" size="sm" onClick={handleLogout}>
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-3">
        <Button
          size="sm"
          variant={activeTab === "submissions" ? "primary" : "secondary"}
          onClick={() => setActiveTab("submissions")}
        >
          Submissions ({pendingCount} pending)
        </Button>
        <Button
          size="sm"
          variant={activeTab === "projects" ? "primary" : "secondary"}
          onClick={() => setActiveTab("projects")}
        >
          Directory Listings ({projects.length})
        </Button>
        <Button
          size="sm"
          variant={activeTab === "audit" ? "primary" : "secondary"}
          onClick={() => setActiveTab("audit")}
        >
          Audit Log ({auditLogs.length})
        </Button>
      </div>

      {dataLoading ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : activeTab === "submissions" ? (
        <div className="space-y-3">
          {submissions.length === 0 ? (
            <Card className="p-8 text-center text-sm text-text-secondary">
              No project submissions yet.
            </Card>
          ) : (
            submissions.map((sub) => (
              <Card key={sub.id} className="p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-semibold text-text-primary">
                        {sub.projectName}
                      </h3>
                      <Badge
                        variant={
                          sub.submissionStatus === "PENDING"
                            ? "warning"
                            : sub.submissionStatus === "APPROVED"
                              ? "success"
                              : "danger"
                        }
                      >
                        {sub.submissionStatus}
                      </Badge>
                      <Badge variant="outline">{sub.category.name}</Badge>
                      <Badge variant="default">{sub.network.name}</Badge>
                    </div>
                    <p className="text-xs text-text-secondary mt-1">{sub.tagline}</p>
                    <p className="text-xs text-text-secondary mt-1">
                      Contact: <span className="font-mono">{sub.contactEmail}</span> ·{" "}
                      <a
                        href={sub.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-brand hover:underline inline-flex items-center gap-0.5"
                      >
                        {sub.website} <ExternalLink className="h-3 w-3" />
                      </a>
                    </p>
                  </div>

                  {sub.submissionStatus === "PENDING" && (
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => approveSubmission(sub.id)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve as Listed
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => rejectSubmission(sub.id)}
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </Button>
                    </div>
                  )}
                </div>
                <p className="text-xs text-text-secondary bg-bg-elevated/50 rounded-lg p-3">
                  {sub.description}
                </p>
              </Card>
            ))
          )}
        </div>
      ) : activeTab === "projects" ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-bg-secondary/60 text-text-secondary">
                <tr>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Verification</th>
                  <th className="px-4 py-3">Featured</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {projects.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-medium text-text-primary">{p.name}</td>
                    <td className="px-4 py-3 text-text-secondary">{p.category.name}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <VerificationBadge status={p.verificationStatus} />
                        <select
                          value={p.verificationStatus}
                          onChange={(e) =>
                            updateProject(p.id, {
                              verificationStatus: e.target.value as VerificationStatus,
                            })
                          }
                          aria-label={`Update verification status for ${p.name}`}
                          className="h-7 rounded border border-border bg-bg-secondary px-2 text-xs text-text-primary"
                        >
                          <option value="LISTED">Listed</option>
                          <option value="OFFICIAL_LINKS_CHECKED">Official Links Checked</option>
                          <option value="CONTRACT_VERIFIED">Contract Verified</option>
                        </select>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Button
                        size="sm"
                        variant={p.featured ? "primary" : "outline"}
                        onClick={() => updateProject(p.id, { featured: !p.featured })}
                      >
                        <Star className="h-3 w-3" />
                        {p.featured ? "Featured" : "Standard"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card className="p-5 space-y-2">
          {auditLogs.length === 0 ? (
            <p className="text-xs text-text-secondary">No admin actions logged yet.</p>
          ) : (
            auditLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2 border-b border-border last:border-0 text-xs"
              >
                <div>
                  <Badge variant="outline" className="mr-2">
                    {log.action}
                  </Badge>
                  <span className="text-text-primary">{log.details}</span>
                </div>
                <span className="text-text-secondary font-mono">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </Card>
      )}
    </div>
  );
}
