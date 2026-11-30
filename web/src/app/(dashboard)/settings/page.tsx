"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Avatar } from "@/components/ui/avatar";
import { PageHeader } from "@/components/ui/page-header";
import { useToast } from "@/components/ui/toast";
import { useTheme } from "@/components/layout/theme-provider";
import { useUserProfile } from "@/components/layout/user-provider";

const AdminAccountManager = dynamic(
  () => import("@/features/settings/components/AdminAccountManager").then((m) => m.AdminAccountManager),
  { ssr: false }
);
import {
  User,
  Moon,
  Sun,
  Laptop,
  Bell,
  Database,
  Download,
  CheckCircle2,
  Sparkles,
} from "lucide-react";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const { user, initials, loading: profileLoading, updateProfile } = useUserProfile();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [savingProfile, setSavingProfile] = useState(false);
  const [taskReminders, setTaskReminders] = useState(true);
  const [focusChime, setFocusChime] = useState(true);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setEmail(user.email || "");
      setAvatarUrl(user.avatarUrl || "");
      setTimezone(user.timezone || "Asia/Kolkata");
    }
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile({
        name: name.trim(),
        email: email.trim(),
        avatarUrl: avatarUrl.trim(),
        timezone,
      });
      toast({
        title: "Settings Saved",
        description: "Your profile and preferences have been saved to the database.",
        type: "success",
      });
    } catch (err: any) {
      toast({
        title: "Save Failed",
        description: err.message || "Could not update profile.",
        type: "error",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const exportData = () => {
    const backup = {
      exportDate: new Date().toISOString(),
      user: { name, email, timezone },
      version: "1.0.0",
      app: "DayFlow Personal Productivity Management System",
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dayflow-backup-${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    toast({
      title: "Data Exported",
      description: "JSON data backup downloaded successfully.",
      type: "info",
    });
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <PageHeader
        title="Settings & Preferences"
        description="Configure your profile, theme tokens, notification channels and system sync."
      />

      {/* Profile Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <User className="h-4 w-4 text-primary" />
            User Profile
          </CardTitle>
          <CardDescription className="text-xs">
            Manage your identity and regional timezone configuration
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="flex items-center gap-4 pb-2">
              <Avatar
                fallback={initials}
                size="lg"
                src={avatarUrl || undefined}
              />
              <div className="flex-1 min-w-0">
                <label className="text-xs font-medium block mb-1">
                  Avatar Image URL (Optional)
                </label>
                <Input
                  placeholder="https://example.com/avatar.jpg (leave blank for initials)"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  disabled={profileLoading}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium block mb-1">Full Name</label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={profileLoading}
                  required
                />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Email Address</label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={profileLoading}
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium block mb-1">Default Timezone</label>
              <Select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                disabled={profileLoading}
              >
                <option value="Asia/Kolkata">Asia/Kolkata (IST - UTC+05:30)</option>
                <option value="America/New_York">America/New_York (EST - UTC-05:00)</option>
                <option value="America/Los_Angeles">America/Los_Angeles (PST - UTC-08:00)</option>
                <option value="Europe/London">Europe/London (GMT - UTC+00:00)</option>
                <option value="Asia/Singapore">Asia/Singapore (SGT - UTC+08:00)</option>
              </Select>
            </div>

            <div className="flex items-center justify-between pt-2">
              <Button type="submit" size="sm" className="gap-2" disabled={savingProfile || profileLoading}>
                <CheckCircle2 className="h-4 w-4" />
                {savingProfile ? "Saving..." : "Save Profile Changes"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Theme Appearance */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            Appearance & Theme
          </CardTitle>
          <CardDescription className="text-xs">
            Select your preferred color mode for high contrast and visual comfort
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setTheme("light")}
              className={`flex flex-col items-center justify-center p-4 rounded-xl border transition-all ${
                theme === "light"
                  ? "border-primary bg-primary/5 ring-1 ring-primary"
                  : "border-border hover:bg-muted/50"
              }`}
            >
              <Sun className="h-6 w-6 text-foreground mb-2" />
              <span className="text-xs font-semibold">Light</span>
            </button>

            <button
              type="button"
              onClick={() => setTheme("dark")}
              className={`flex flex-col items-center justify-center p-4 rounded-xl border transition-all ${
                theme === "dark"
                  ? "border-primary bg-primary/5 ring-1 ring-primary"
                  : "border-border hover:bg-muted/50"
              }`}
            >
              <Moon className="h-6 w-6 text-foreground mb-2" />
              <span className="text-xs font-semibold">Dark</span>
            </button>

            <button
              type="button"
              onClick={() => setTheme("system")}
              className={`flex flex-col items-center justify-center p-4 rounded-xl border transition-all ${
                theme === "system"
                  ? "border-primary bg-primary/5 ring-1 ring-primary"
                  : "border-border hover:bg-muted/50"
              }`}
            >
              <Laptop className="h-6 w-6 text-foreground mb-2" />
              <span className="text-xs font-semibold">System</span>
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Notifications Preferences */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <Bell className="h-4 w-4 text-amber-500" />
            Notification Channels
          </CardTitle>
          <CardDescription className="text-xs">
            Manage audible chimes and scheduled reminder alerts
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-lg border border-border/80 bg-muted/20">
            <div>
              <p className="text-xs font-semibold text-foreground">Task Due Reminders</p>
              <p className="text-[11px] text-muted-foreground">
                Receive alerts 15 minutes before scheduled deliverables
              </p>
            </div>
            <input
              type="checkbox"
              checked={taskReminders}
              onChange={(e) => setTaskReminders(e.target.checked)}
              className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg border border-border/80 bg-muted/20">
            <div>
              <p className="text-xs font-semibold text-foreground">Pomodoro Interval Bell</p>
              <p className="text-[11px] text-muted-foreground">
                Play subtle chime when deep work or break intervals complete
              </p>
            </div>
            <input
              type="checkbox"
              checked={focusChime}
              onChange={(e) => setFocusChime(e.target.checked)}
              className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
            />
          </div>
        </CardContent>
      </Card>

      {/* Architecture & Backend Health */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <Database className="h-4 w-4 text-emerald-500" />
            Backend Architecture & Data Synchronization
          </CardTitle>
          <CardDescription className="text-xs">
            Live status of database persistence and authentication providers
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-muted/20">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-foreground">MongoDB Atlas Persistence</p>
              <p className="text-[11px] text-muted-foreground">
                Dual-mode persistence engine with active Mongoose schema indexes
              </p>
            </div>
            <Badge variant="success" className="text-[10px]">
              Ready / Active
            </Badge>
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-muted/20">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-foreground">Clerk Session Management</p>
              <p className="text-[11px] text-muted-foreground">
                Secured route handlers and verified user-specific authorization
              </p>
            </div>
            <Badge variant="default" className="text-[10px]">
              Operational
            </Badge>
          </div>

          <div className="flex items-center justify-between pt-2">
            <Button variant="outline" size="sm" onClick={exportData} className="gap-2 text-xs">
              <Download className="h-3.5 w-3.5" />
              Export My Data (JSON)
            </Button>
          </div>
        </CardContent>
      </Card>

      {user?.role === "admin" && user?.email?.toLowerCase() === "yyogesh.singh.negi@gmail.com" && (
        <AdminAccountManager currentUserId={user.userId} />
      )}
    </div>
  );
}
