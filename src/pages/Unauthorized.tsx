import { ShieldAlert, LogOut, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "react-router-dom";

export default function Unauthorized() {
  const { user, logout, getDefaultRoute } = useAuth();
  const defaultRoute = getDefaultRoute();
  const hasSomeAccess = defaultRoute !== "/unauthorized" && defaultRoute !== "/login";

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4" dir="rtl">
      <Card className="max-w-md w-full text-center border-destructive/20 shadow-lg">
        <CardHeader className="space-y-3">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <ShieldAlert className="h-8 w-8" />
          </div>
          <CardTitle className="text-xl font-bold">غير مصرح لك بالوصول</CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            مرحباً {user?.fullName || user?.username}، لا تملك الصلاحيات الكافية للوصول إلى هذه الصفحة.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            يرجى مراجعة مدير النظام لمنحك الصلاحيات المطلوبة الخاصة بمهام عملك.
          </p>
        </CardContent>
        <CardFooter className="flex flex-col gap-2 sm:flex-row justify-center">
          {hasSomeAccess && (
            <Button asChild variant="default" className="w-full sm:w-auto">
              <Link to={defaultRoute}>
                <Home className="ml-2 h-4 w-4" />
                العودة للصفحة المتاحة
              </Link>
            </Button>
          )}
          <Button variant="outline" onClick={logout} className="w-full sm:w-auto">
            <LogOut className="ml-2 h-4 w-4" />
            تسجيل الخروج
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
