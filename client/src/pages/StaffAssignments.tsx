import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import { 
  Users, UserCheck, FileText, AlertCircle, Loader2, 
  Clock, CheckCircle, XCircle, Eye, UserPlus
} from "lucide-react";
import { Link } from "wouter";
import { REQUEST_STATUSES } from "../../../shared/constants";

export default function StaffAssignments() {
  const [, navigate] = useLocation();
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const utils = trpc.useUtils();

  const [selectedStaff, setSelectedStaff] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState<number | null>(null);
  const [assignToStaffId, setAssignToStaffId] = useState<string>("");

  // Redirect to login if not authenticated, or to staff dashboard if not admin
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate("/staff/login");
    } else if (!authLoading && isAuthenticated && user?.role !== "admin") {
      navigate("/staff");
    }
  }, [authLoading, isAuthenticated, user, navigate]);

  const staffSummaryQuery = trpc.admin.getStaffAssignments.useQuery(undefined, {
    enabled: isAuthenticated && user?.role === "admin",
  });

  const requestsQuery = trpc.admin.getRequestsWithAssignments.useQuery(
    {
      staffId: selectedStaff !== "all" ? parseInt(selectedStaff) : undefined,
      status: selectedStatus !== "all" ? selectedStatus : undefined,
      limit: 50,
      offset: 0,
    },
    { enabled: isAuthenticated && user?.role === "admin" }
  );

  const staffListQuery = trpc.staff.getAllStaff.useQuery(undefined, {
    enabled: isAuthenticated && user?.role === "admin",
  });

  const assignMutation = trpc.admin.assignStaffToRequest.useMutation({
    onSuccess: () => {
      toast.success("Request assigned successfully");
      utils.admin.getRequestsWithAssignments.invalidate();
      utils.admin.getStaffAssignments.invalidate();
      setAssignDialogOpen(false);
      setSelectedRequestId(null);
      setAssignToStaffId("");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to assign request");
    },
  });

  if (authLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Skeleton className="h-8 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
          <Skeleton className="h-96" />
        </div>
      </DashboardLayout>
    );
  }

  if (!isAuthenticated || user?.role !== "admin") {
    return null;
  }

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

  const handleAssign = () => {
    if (selectedRequestId === null) return;
    
    assignMutation.mutate({
      requestId: selectedRequestId,
      staffId: assignToStaffId ? parseInt(assignToStaffId) : null,
    });
  };

  const openAssignDialog = (requestId: number, currentStaffId: number | null) => {
    setSelectedRequestId(requestId);
    setAssignToStaffId(currentStaffId?.toString() || "");
    setAssignDialogOpen(true);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold">Staff Assignments</h1>
          <p className="text-muted-foreground">Manage request assignments across staff members</p>
        </div>

        {/* Staff Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {staffSummaryQuery.isLoading ? (
            [1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-32" />)
          ) : staffSummaryQuery.data && staffSummaryQuery.data.length > 0 ? (
            staffSummaryQuery.data.map((staff) => (
              <Card 
                key={staff.staffId} 
                className={`cursor-pointer transition-all hover:shadow-md ${
                  selectedStaff === staff.staffId?.toString() ? "ring-2 ring-primary" : ""
                }`}
                onClick={() => setSelectedStaff(
                  selectedStaff === staff.staffId?.toString() ? "all" : staff.staffId?.toString() || "all"
                )}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <UserCheck className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-sm font-medium truncate">
                        {staff.staffName || "Unknown"}
                      </CardTitle>
                      <CardDescription className="text-xs truncate">
                        {staff.staffEmail || "No email"}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div>
                      <p className="text-2xl font-bold">{Number(staff.totalAssigned) || 0}</p>
                      <p className="text-xs text-muted-foreground">Total</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-yellow-600">{Number(staff.pendingCount) || 0}</p>
                      <p className="text-xs text-muted-foreground">Pending</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-blue-600">{Number(staff.processingCount) || 0}</p>
                      <p className="text-xs text-muted-foreground">Processing</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card className="col-span-full">
              <CardContent className="py-8 text-center">
                <Users className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No staff members found</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Promote users to staff or admin role to see them here
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Request Assignments</CardTitle>
            <CardDescription>View and manage request assignments</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4 mb-4">
              <div className="w-48">
                <Select value={selectedStaff} onValueChange={setSelectedStaff}>
                  <SelectTrigger>
                    <SelectValue placeholder="Filter by staff" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Staff</SelectItem>
                    {staffListQuery.data?.map((staff) => (
                      <SelectItem key={staff.id} value={staff.id.toString()}>
                        {staff.name || staff.email || `Staff #${staff.id}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="w-48">
                <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                  <SelectTrigger>
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    {REQUEST_STATUSES.map((status) => (
                      <SelectItem key={status.value} value={status.value}>
                        {status.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Requests Table */}
            {requestsQuery.isLoading ? (
              <Skeleton className="h-64" />
            ) : requestsQuery.data?.requests && requestsQuery.data.requests.length > 0 ? (
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Request #</TableHead>
                      <TableHead>Requester</TableHead>
                      <TableHead>Case Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Assigned To</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requestsQuery.data.requests.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell className="font-mono text-sm">{request.requestNumber}</TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">{request.fullName}</p>
                            <p className="text-xs text-muted-foreground">{request.email}</p>
                          </div>
                        </TableCell>
                        <TableCell className="capitalize">{request.caseType?.replace(/_/g, " ")}</TableCell>
                        <TableCell>{getStatusBadge(request.status)}</TableCell>
                        <TableCell>
                          {request.assignedStaffName ? (
                            <div className="flex items-center gap-2">
                              <UserCheck className="w-4 h-4 text-green-600" />
                              <span>{request.assignedStaffName}</span>
                            </div>
                          ) : (
                            <span className="text-muted-foreground text-sm">Unassigned</span>
                          )}
                        </TableCell>
                        <TableCell>{formatDate(request.createdAt)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openAssignDialog(request.id, request.assignedStaffId)}
                            >
                              <UserPlus className="w-4 h-4" />
                            </Button>
                            <Link href={`/staff/requests/${request.id}`}>
                              <Button variant="ghost" size="sm">
                                <Eye className="w-4 h-4" />
                              </Button>
                            </Link>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-8">
                <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No requests found</p>
              </div>
            )}

            {requestsQuery.data && (
              <p className="text-sm text-muted-foreground mt-4">
                Showing {requestsQuery.data.requests.length} of {requestsQuery.data.total} requests
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Assign Dialog */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Request</DialogTitle>
            <DialogDescription>
              Select a staff member to assign this request to
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Select value={assignToStaffId} onValueChange={setAssignToStaffId}>
              <SelectTrigger>
                <SelectValue placeholder="Select staff member" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="unassigned">Unassign</SelectItem>
                {staffListQuery.data?.map((staff) => (
                  <SelectItem key={staff.id} value={staff.id.toString()}>
                    {staff.name || staff.email || `Staff #${staff.id}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAssign} disabled={assignMutation.isPending}>
              {assignMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Assign
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
