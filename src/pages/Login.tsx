import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth, AppRole } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { AR } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardDescription } from "@/components/ui/card";
import {
  Store,
  User,
  Shield,
  Lock,
  Loader2,
  Eye,
  EyeOff,
  ArrowRight,
  ChevronLeft,
  Search,
  RefreshCw,
  AlertCircle,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface UserProfileOption {
  id: number;
  username: string;
  fullName: string;
  role: AppRole;
}

function getInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "م";
  const parts = trimmed.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0].charAt(0)}${parts[1].charAt(0)}`;
  }
  return trimmed.slice(0, 2);
}

export default function Login() {
  const [searchParams] = useSearchParams();
  const selectedUsername = searchParams.get("user") || "";

  const [searchQuery, setSearchQuery] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const passwordInputRef = useRef<HTMLInputElement>(null);
  const { login } = useAuth();
  const navigate = useNavigate();

  const {
    data: profiles = [],
    isLoading: isLoadingProfiles,
    isError: isProfilesError,
    refetch: refetchProfiles,
  } = useQuery({
    queryKey: ["auth-profiles"],
    queryFn: () => api.get<UserProfileOption[]>("/auth/users"),
    staleTime: 1000 * 30,
  });

  const { data: setupStatus } = useQuery({
    queryKey: ["auth-check-setup"],
    queryFn: () => api.get<{ adminExists: boolean }>("/auth/check-setup"),
    enabled: !isLoadingProfiles && !isProfilesError && profiles.length === 0,
  });

  const selectedProfile = useMemo(() => {
    if (!selectedUsername) return null;
    return profiles.find((p) => p.username === selectedUsername) ?? null;
  }, [profiles, selectedUsername]);

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return profiles;
    return profiles.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.username.toLowerCase().includes(q)
    );
  }, [profiles, searchQuery]);

  // Reset password state & move focus to password input when a user is chosen
  useEffect(() => {
    setPassword("");
    setShowPassword(false);
    setLoginError(null);

    if (selectedProfile) {
      const timer = window.setTimeout(() => {
        passwordInputRef.current?.focus();
      }, 50);
      return () => window.clearTimeout(timer);
    }
  }, [selectedProfile]);

  // Keep page title descriptive of current auth step
  useEffect(() => {
    const prevTitle = document.title;
    if (selectedProfile) {
      document.title = `تسجيل الدخول (${selectedProfile.fullName}) | النور للأدوات المنزلية`;
    } else {
      document.title = `اختر المستخدم | النور للأدوات المنزلية`;
    }
    return () => {
      document.title = prevTitle;
    };
  }, [selectedProfile]);

  // If no admin exists on fresh installation, redirect to initial admin setup
  if (
    !isLoadingProfiles &&
    !isProfilesError &&
    profiles.length === 0 &&
    setupStatus &&
    !setupStatus.adminExists
  ) {
    return <Navigate to="/setup" replace />;
  }

  // If URL specifies a user that no longer exists or is inactive, return to user selection
  if (!isLoadingProfiles && !isProfilesError && selectedUsername && !selectedProfile) {
    return <Navigate to="/login" replace />;
  }

  const handleSelectProfile = (profile: UserProfileOption) => {
    navigate(`/login?user=${encodeURIComponent(profile.username)}`);
  };

  const handleBackToSelection = () => {
    setPassword("");
    setLoginError(null);
    navigate("/login");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProfile) return;

    if (!password.trim()) {
      const msg = "يرجى إدخال كلمة المرور";
      setLoginError(msg);
      toast.error(msg);
      passwordInputRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    setLoginError(null);

    const { error } = await login(selectedProfile.username, password);

    if (error) {
      setLoginError(error);
      toast.error(error);
      setIsSubmitting(false);
      passwordInputRef.current?.focus();
      passwordInputRef.current?.select();
    } else {
      toast.success(`مرحباً بك، ${selectedProfile.fullName}`);
      navigate("/", { replace: true });
    }
  };

  return (
    <main
      className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-secondary/20 flex items-center justify-center p-4"
      dir="rtl"
    >
      {selectedProfile ? (
        /* Step 2: Password Entry for Selected User */
        <Card className="w-full max-w-md shadow-xl border-2 animate-fade-in">
          <CardHeader className="space-y-4 pb-6">
            <div className="flex items-center justify-between">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleBackToSelection}
                disabled={isSubmitting}
                className="gap-1.5 text-muted-foreground hover:text-foreground -mr-2"
              >
                <ArrowRight className="h-4 w-4" />
                تغيير المستخدم
              </Button>
              <Badge
                variant={selectedProfile.role === "admin" ? "default" : "secondary"}
                className="gap-1"
              >
                {selectedProfile.role === "admin" ? (
                  <Shield className="h-3 w-3" />
                ) : (
                  <User className="h-3 w-3" />
                )}
                {selectedProfile.role === "admin"
                  ? AR.auth.adminRole
                  : AR.auth.workerRole}
              </Badge>
            </div>

            <div className="flex flex-col items-center text-center space-y-3 pt-2">
              <div
                className={cn(
                  "flex h-20 w-20 items-center justify-center rounded-full text-2xl font-bold shadow-md ring-4",
                  selectedProfile.role === "admin"
                    ? "bg-primary text-primary-foreground ring-primary/20"
                    : "bg-secondary text-secondary-foreground ring-border"
                )}
                aria-hidden="true"
              >
                {getInitials(selectedProfile.fullName)}
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight">
                  {selectedProfile.fullName}
                </h1>
                <p className="text-sm text-muted-foreground mt-0.5 font-mono" dir="ltr">
                  @{selectedProfile.username}
                </p>
              </div>
            </div>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              {/* Hidden username input helps password managers pair saved credentials */}
              <input
                type="text"
                name="username"
                value={selectedProfile.username}
                autoComplete="username"
                spellCheck={false}
                autoCorrect="off"
                autoCapitalize="none"
                readOnly
                tabIndex={-1}
                aria-hidden="true"
                className="sr-only"
              />

              <div className="space-y-2">
                <Label htmlFor="password" className="flex items-center gap-2">
                  <Lock className="h-4 w-4" />
                  {AR.auth.password}
                </Label>
                <div className="relative">
                  <Input
                    ref={passwordInputRef}
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (loginError) setLoginError(null);
                    }}
                    placeholder="أدخل كلمة المرور للدخول"
                    className={cn(
                      "h-12 text-base pl-11 pr-4",
                      loginError && "border-destructive focus-visible:ring-destructive"
                    )}
                    disabled={isSubmitting}
                    autoComplete="current-password"
                    enterKeyHint="done"
                    required
                    aria-invalid={loginError ? "true" : undefined}
                    aria-describedby={loginError ? "login-error" : undefined}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={showPassword ? "إخفاء كلمة المرور" : "عرض كلمة المرور"}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>

                {loginError && (
                  <p
                    id="login-error"
                    role="alert"
                    className="flex items-center gap-1.5 text-sm text-destructive font-medium pt-1"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{loginError}</span>
                  </p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full h-12 text-base font-medium"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="ml-2 h-5 w-5 animate-spin" />
                    جاري الدخول...
                  </>
                ) : (
                  AR.auth.login
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        /* Step 1: User Selection Screen */
        <Card className="w-full max-w-3xl shadow-xl border-2 animate-fade-in">
          <CardHeader className="text-center space-y-4 pb-6">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary shadow-lg">
              <Store className="h-8 w-8 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold leading-none tracking-tight">
                النور للأدوات المنزلية
              </h1>
              <CardDescription className="text-base mt-2">
                اختر حسابك للمتابعة وتسجيل الدخول
              </CardDescription>
            </div>

            {profiles.length > 6 && (
              <div role="search" className="pt-2 max-w-sm mx-auto w-full">
                <div className="relative">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                  <Input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث عن اسم المستخدم..."
                    aria-label="بحث عن مستخدم"
                    spellCheck={false}
                    autoCorrect="off"
                    autoCapitalize="none"
                    className="pr-9 h-10"
                  />
                </div>
              </div>
            )}
          </CardHeader>

          <CardContent className="pb-8">
            {isLoadingProfiles ? (
              <div className="flex flex-col items-center justify-center py-12 gap-3 text-muted-foreground">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-sm">جاري تحميل قائمة المستخدمين...</p>
              </div>
            ) : isProfilesError ? (
              <div className="flex flex-col items-center justify-center py-10 gap-4 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                  <AlertCircle className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">
                    تعذر تحميل قائمة المستخدمين
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    تأكد من تشغيل الخادم ثم أعد المحاولة
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => refetchProfiles()}
                  className="gap-2"
                >
                  <RefreshCw className="h-4 w-4" />
                  إعادة المحاولة
                </Button>
              </div>
            ) : profiles.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 gap-4 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <Users className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">
                    لا توجد حسابات نشطة حالياً
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    يرجى التواصل مع مسؤول النظام أو إعداد حساب المدير الأول
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/setup")}
                >
                  إعداد حساب المدير
                </Button>
              </div>
            ) : filteredProfiles.length === 0 ? (
              <div className="py-10 text-center text-muted-foreground">
                <p>لا يوجد مستخدم يطابق "{searchQuery}"</p>
              </div>
            ) : (
              <ul
                className={cn(
                  "grid gap-3.5",
                  filteredProfiles.length === 1
                    ? "grid-cols-1 max-w-sm mx-auto"
                    : filteredProfiles.length === 2
                    ? "grid-cols-1 sm:grid-cols-2 max-w-xl mx-auto"
                    : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                )}
              >
                {filteredProfiles.map((profile) => {
                  const isAdmin = profile.role === "admin";
                  return (
                    <li key={profile.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectProfile(profile)}
                        className={cn(
                          "group w-full min-h-[84px] flex items-center gap-3.5 rounded-xl border-2 bg-card p-4 text-right transition-all duration-200",
                          "hover:border-primary hover:bg-accent/50 hover:shadow-md hover:-translate-y-0.5",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                          isAdmin ? "border-primary/30" : "border-border"
                        )}
                      >
                        <div
                          className={cn(
                            "flex h-[52px] w-[52px] items-center justify-center rounded-full text-lg font-bold shrink-0 transition-transform group-hover:scale-105",
                            isAdmin
                              ? "bg-primary text-primary-foreground shadow-sm"
                              : "bg-secondary text-secondary-foreground"
                          )}
                          aria-hidden="true"
                        >
                          {getInitials(profile.fullName)}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-base text-foreground truncate">
                              {profile.fullName}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge
                              variant={isAdmin ? "default" : "secondary"}
                              className="text-[11px] px-2 py-0 h-5 gap-1 font-medium"
                            >
                              {isAdmin ? (
                                <Shield className="h-3 w-3" />
                              ) : (
                                <User className="h-3 w-3" />
                              )}
                              {isAdmin ? AR.auth.adminRole : AR.auth.workerRole}
                            </Badge>
                            {profile.fullName !== profile.username && (
                              <span
                                className="text-xs text-muted-foreground font-mono truncate"
                                dir="ltr"
                              >
                                @{profile.username}
                              </span>
                            )}
                          </div>
                        </div>

                        <ChevronLeft
                          className="h-5 w-5 text-muted-foreground/60 group-hover:text-primary group-hover:-translate-x-0.5 transition-all shrink-0"
                          aria-hidden="true"
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      )}
    </main>
  );
}
