import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line
} from "recharts";
import { 
  Loader2, TrendingUp, Clock, Users, FileText, 
  BarChart3, PieChartIcon, Activity
} from "lucide-react";

const COLORS = ['#1e3a5f', '#2563eb', '#3b82f6', '#60a5fa', '#93c5fd', '#bfdbfe'];

export default function Reports() {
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

  const analyticsQuery = trpc.staff.getAnalytics.useQuery(
    undefined,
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

  const data = analyticsQuery.data;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Reports & Analytics</h1>
          <p className="text-muted-foreground">Request volume trends, processing times, and staff workload metrics</p>
        </div>

        {analyticsQuery.isLoading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <Card key={i}>
                <CardContent className="pt-6">
                  <Skeleton className="h-20 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <>
            {/* Key Metrics */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-primary/10 rounded-lg">
                      <FileText className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Total Requests</p>
                      <p className="text-2xl font-bold">{data?.totalRequests || 0}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-amber-100 rounded-lg">
                      <Clock className="w-6 h-6 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Pending</p>
                      <p className="text-2xl font-bold">{data?.stats?.pending || 0}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-green-100 rounded-lg">
                      <TrendingUp className="w-6 h-6 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Completed</p>
                      <p className="text-2xl font-bold">{data?.stats?.completed || 0}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-blue-100 rounded-lg">
                      <Activity className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Avg. Processing Time</p>
                      <p className="text-2xl font-bold">{data?.avgProcessingTime || 0} days</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Charts Row 1 */}
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Monthly Trends */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="w-5 h-5" />
                    Monthly Request Volume
                  </CardTitle>
                  <CardDescription>Requests received over the last 6 months</CardDescription>
                </CardHeader>
                <CardContent>
                  {data?.monthlyData && data.monthlyData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={data.monthlyData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="total" name="Total" fill="#1e3a5f" />
                        <Bar dataKey="completed" name="Completed" fill="#22c55e" />
                        <Bar dataKey="pending" name="Pending" fill="#f59e0b" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                      No data available yet
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Case Type Distribution */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <PieChartIcon className="w-5 h-5" />
                    Requests by Case Type
                  </CardTitle>
                  <CardDescription>Distribution of request types</CardDescription>
                </CardHeader>
                <CardContent>
                  {data?.caseTypeData && data.caseTypeData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={data.caseTypeData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ type, percent }) => `${type} (${(percent * 100).toFixed(0)}%)`}
                          outerRadius={100}
                          fill="#8884d8"
                          dataKey="count"
                          nameKey="type"
                        >
                          {data.caseTypeData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                      No data available yet
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Charts Row 2 */}
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Delivery Method */}
              <Card>
                <CardHeader>
                  <CardTitle>Delivery Method Breakdown</CardTitle>
                  <CardDescription>How requesters prefer to receive their reports</CardDescription>
                </CardHeader>
                <CardContent>
                  {data?.deliveryMethods && Object.keys(data.deliveryMethods).length > 0 ? (
                    <div className="space-y-4">
                      {Object.entries(data.deliveryMethods).map(([method, count]) => {
                        const total = Object.values(data.deliveryMethods).reduce((a, b) => a + b, 0);
                        const percentage = total > 0 ? ((count as number) / total) * 100 : 0;
                        const labels: Record<string, string> = {
                          pickup: "In-Person Pickup",
                          mail: "Mail Delivery",
                          email: "Email Delivery"
                        };
                        return (
                          <div key={method} className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span className="font-medium">{labels[method] || method}</span>
                              <span className="text-muted-foreground">{count} ({percentage.toFixed(1)}%)</span>
                            </div>
                            <div className="h-2 bg-muted rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-primary rounded-full transition-all"
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="h-[200px] flex items-center justify-center text-muted-foreground">
                      No data available yet
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Staff Workload */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5" />
                    Staff Workload
                  </CardTitle>
                  <CardDescription>Current request assignments by staff member</CardDescription>
                </CardHeader>
                <CardContent>
                  {data?.staffWorkload && data.staffWorkload.length > 0 ? (
                    <div className="space-y-4">
                      {data.staffWorkload.map((staff) => (
                        <div key={staff.id} className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="font-medium">{staff.name}</span>
                            <span className="text-sm text-muted-foreground">
                              {staff.total} total ({staff.pending} pending, {staff.processing} processing)
                            </span>
                          </div>
                          <div className="flex h-2 rounded-full overflow-hidden bg-muted">
                            {staff.pending > 0 && (
                              <div 
                                className="bg-amber-500"
                                style={{ width: `${(staff.pending / staff.total) * 100}%` }}
                              />
                            )}
                            {staff.processing > 0 && (
                              <div 
                                className="bg-blue-500"
                                style={{ width: `${(staff.processing / staff.total) * 100}%` }}
                              />
                            )}
                            {staff.completed > 0 && (
                              <div 
                                className="bg-green-500"
                                style={{ width: `${(staff.completed / staff.total) * 100}%` }}
                              />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="h-[200px] flex items-center justify-center text-muted-foreground">
                      No staff assignments yet
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Status Summary */}
            <Card>
              <CardHeader>
                <CardTitle>Status Summary</CardTitle>
                <CardDescription>Current status distribution of all requests</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <div className="text-center p-4 bg-amber-50 rounded-lg border border-amber-200">
                    <p className="text-3xl font-bold text-amber-700">{data?.stats?.pending || 0}</p>
                    <p className="text-sm text-amber-600">Pending</p>
                  </div>
                  <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <p className="text-3xl font-bold text-blue-700">{data?.stats?.processing || 0}</p>
                    <p className="text-sm text-blue-600">Processing</p>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200">
                    <p className="text-3xl font-bold text-green-700">{data?.stats?.ready || 0}</p>
                    <p className="text-sm text-green-600">Ready</p>
                  </div>
                  <div className="text-center p-4 bg-slate-50 rounded-lg border border-slate-200">
                    <p className="text-3xl font-bold text-slate-700">{data?.stats?.completed || 0}</p>
                    <p className="text-sm text-slate-600">Completed</p>
                  </div>
                  <div className="text-center p-4 bg-red-50 rounded-lg border border-red-200">
                    <p className="text-3xl font-bold text-red-700">{data?.stats?.denied || 0}</p>
                    <p className="text-sm text-red-600">Denied</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
