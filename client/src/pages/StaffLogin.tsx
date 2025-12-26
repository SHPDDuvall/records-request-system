import { useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield, LogIn, Loader2, ArrowLeft } from "lucide-react";
import { Link } from "wouter";

export default function StaffLogin() {
  const [, navigate] = useLocation();
  const { user, loading, isAuthenticated } = useAuth();

  // Redirect to dashboard if already authenticated as staff/admin
  useEffect(() => {
    if (!loading && isAuthenticated && (user?.role === "admin" || user?.role === "staff")) {
      navigate("/staff");
    }
  }, [loading, isAuthenticated, user, navigate]);

  const handleLogin = () => {
    window.location.href = getLoginUrl();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-primary/10 to-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // If authenticated but not staff/admin, show access denied
  if (isAuthenticated && user?.role !== "admin" && user?.role !== "staff") {
    return (
      <div className="min-h-screen bg-gradient-to-b from-primary/10 to-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto w-20 h-24 mb-4">
              <img src="/shpd-logo.png" alt="SHPD" className="w-full h-full object-contain" />
            </div>
            <CardTitle className="text-xl text-destructive">Access Denied</CardTitle>
            <CardDescription>
              You do not have permission to access the staff dashboard. Please contact your administrator if you believe this is an error.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center text-sm text-muted-foreground">
              Logged in as: <span className="font-medium">{user?.email || user?.name}</span>
            </div>
            <div className="flex flex-col gap-2">
              <Link href="/">
                <Button variant="outline" className="w-full">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Return to Public Site
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-primary/10 to-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-20 h-24 mb-4">
            <img src="/shpd-logo.png" alt="SHPD" className="w-full h-full object-contain" />
          </div>
          <CardTitle className="text-2xl">Staff Portal</CardTitle>
          <CardDescription>
            Shaker Heights Police Department<br />
            Records Division Management System
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-muted/50 rounded-lg p-4 text-center">
            <Shield className="w-10 h-10 mx-auto mb-2 text-primary" />
            <p className="text-sm text-muted-foreground">
              This area is restricted to authorized personnel only. Please sign in with your department credentials.
            </p>
          </div>

          <Button onClick={handleLogin} className="w-full" size="lg">
            <LogIn className="w-4 h-4 mr-2" />
            Sign In to Staff Portal
          </Button>

          <div className="text-center">
            <Link href="/">
              <Button variant="link" className="text-muted-foreground">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Return to Public Site
              </Button>
            </Link>
          </div>

          <div className="border-t pt-4">
            <p className="text-xs text-center text-muted-foreground">
              Need access? Contact your supervisor or the IT department.<br />
              For technical support, call (216) 491-1200.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
