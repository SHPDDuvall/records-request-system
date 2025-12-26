import { useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Clock, CheckCircle, FileText, AlertCircle, XCircle, 
  TrendingUp, Users, Calendar, ArrowRight, Loader2
} from "lucide-react";
import { Link } from "wouter";
import { REQUEST_STATUSES } from "../../../shared/constants";

export default function StaffDashboard() {
  const [, navigate] = useLocation();
  const { user, loading: authLoading, isAuthenticated } = useAuth();

  // Redirect to login if not authenticated or not staff
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate("/staff/login");
    } else if (!authLoading && isAuthenticated && user?.role !== "admin" && user?.role !== "staff") {
      navigate("/staff/login");
    }
  }, [authLoading, isAuthenticated, user, navigate]);

  const statsQuery = trpc.staff.getStats.useQuery(undefined, {
    enabled: isAuthenticated && (user?.role === "admin" || user?.role === "staff"),
  });

  const recentRequestsQuery = trpc.staff.getAllRequests.useQuery(
    { limit: 5 },
    { enabled: isAuthenticated && (user?.role === "admin" || user?.role === "staff") }
  );

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated || (user?.role !== "admin" && user?.role !== "staff")) {
    return null;
  }

  const stats = statsQuery.data;
  const recentRequests = recentRequestsQuery.data?.requests || [];

  const statCards = [
    { 
      label: "Pending", 
      value: stats?.pending || 0, 
      icon: Clock, 
      color: "text-amber-600 bg-amber-100",
      description: "Awaiting review"
    },
    { 
      label: "Processing", 
      value: stats?.processing || 0, 
      icon: FileText, 
      color: "text-blue-600 bg-blue-100",
      description: "Being prepared"
    },
    { 
      label: "Ready", 
      value: stats?.ready || 0, 
      icon: CheckCircle, 
      color: "text-emerald-600 bg-emerald-100",
      description: "Ready for delivery"
    },
    { 
      label: "Completed", 
      value: stats?.completed || 0, 
      icon: CheckCircle, 
      color: "text-green-600 bg-green-100",
      description: "Fulfilled"
    },
    { 
      label: "Denied", 
      value: stats?.denied || 0, 
      icon: XCircle, 
      color: "text-red-600 bg-red-100",
      description: "Could not fulfill"
    },
  ];

  const getStatusBadge = (status: string) => {
    const statusInfo = REQUEST_STATUSES.find(s => s.value === status);
    return (
      <Badge className={statusInfo?.color || "bg-gray-100 text-gray-800"}>
        {statusInfo?.label || status}
      </Badge>
    );
  };

  const formatDate = (date: Date | string) => {
    const d = typeof date === "string" ? new Date(date) : date;
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground">Welcome back, {user?.name || "Staff"}</p>
          </div>
          <Link href="/staff/requests">
            <Button>
              <FileText className="w-4 h-4 mr-2" />
              View All Requests
            </Button>
          </Link>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {statCards.map((stat) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.label}>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      {statsQuery.isLoading ? (
                        <Skeleton className="h-8 w-16 mb-1" />
                      ) : (
                        <p className="text-2xl font-bold">{stat.value}</p>
                      )}
                      <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                    </div>
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${stat.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Total Requests Card */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Requests</p>
                {statsQuery.isLoading ? (
                  <Skeleton className="h-10 w-24 mt-1" />
                ) : (
                  <p className="text-3xl font-bold">{stats?.total || 0}</p>
                )}
              </div>
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Requests */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Recent Requests</CardTitle>
                <CardDescription>Latest police report requests</CardDescription>
              </div>
              <Link href="/staff/requests">
                <Button variant="ghost" size="sm">
                  View All <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {recentRequestsQuery.isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center justify-between py-3 border-b last:border-0">
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-48" />
                    </div>
                    <Skeleton className="h-6 w-20" />
                  </div>
                ))}
              </div>
            ) : recentRequests.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No requests yet</p>
              </div>
            ) : (
              <div className="space-y-1">
                {recentRequests.map((request) => (
                  <Link key={request.id} href={`/staff/requests/${request.id}`}>
                    <div className="flex items-center justify-between py-3 px-2 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors border-b last:border-0">
                      <div>
                        <p className="font-mono text-sm font-medium">{request.requestNumber}</p>
                        <p className="text-sm text-muted-foreground">
                          {request.fullName} • {request.caseType}
                        </p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                          <Calendar className="w-3 h-3" />
                          {formatDate(request.createdAt)}
                        </p>
                      </div>
                      {getStatusBadge(request.status)}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Link href="/staff/requests?status=pending">
                <Button variant="outline" className="w-full justify-start">
                  <Clock className="w-4 h-4 mr-2 text-amber-600" />
                  Review Pending Requests
                  {stats?.pending ? (
                    <Badge variant="secondary" className="ml-auto">{stats.pending}</Badge>
                  ) : null}
                </Button>
              </Link>
              <Link href="/staff/requests?status=processing">
                <Button variant="outline" className="w-full justify-start">
                  <FileText className="w-4 h-4 mr-2 text-blue-600" />
                  Processing Requests
                  {stats?.processing ? (
                    <Badge variant="secondary" className="ml-auto">{stats.processing}</Badge>
                  ) : null}
                </Button>
              </Link>
              <Link href="/staff/requests?status=ready">
                <Button variant="outline" className="w-full justify-start">
                  <CheckCircle className="w-4 h-4 mr-2 text-emerald-600" />
                  Ready for Delivery
                  {stats?.ready ? (
                    <Badge variant="secondary" className="ml-auto">{stats.ready}</Badge>
                  ) : null}
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Your Role</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <Users className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="font-medium">{user?.name || "Staff Member"}</p>
                  <Badge variant={user?.role === "admin" ? "default" : "secondary"}>
                    {user?.role === "admin" ? "Administrator" : "Staff"}
                  </Badge>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-4">
                {user?.role === "admin" 
                  ? "You have full access to manage all requests and staff members."
                  : "You can view and process police report requests."}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
