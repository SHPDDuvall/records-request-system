import { useState, useEffect, useRef } from "react";
import { useLocation, useSearch } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { 
  Search, Filter, ChevronLeft, ChevronRight, FileText, 
  Calendar, User, Loader2, Eye, Video, Printer, Download, CheckSquare
} from "lucide-react";
import { Link } from "wouter";
import { REQUEST_STATUSES, CASE_TYPES } from "../../../shared/constants";

export default function StaffRequests() {
  const [, navigate] = useLocation();
  const searchString = useSearch();
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const printRef = useRef<HTMLDivElement>(null);
  const utils = trpc.useUtils();

  // Parse URL params
  const urlParams = new URLSearchParams(searchString);
  const initialStatus = urlParams.get("status") || "all";
  const initialSearch = urlParams.get("search") || "";

  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [page, setPage] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const pageSize = 20;

  // Bulk selection state
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);
  const [bulkStatus, setBulkStatus] = useState<string>("processing");
  const [bulkNotes, setBulkNotes] = useState("");

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Reset page when filters change
  useEffect(() => {
    setPage(0);
    setSelectedIds([]);
  }, [statusFilter, debouncedSearch]);

  // Redirect to login if not authenticated or not staff
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate("/staff/login");
    } else if (!authLoading && isAuthenticated && user?.role !== "admin" && user?.role !== "staff") {
      navigate("/staff/login");
    }
  }, [authLoading, isAuthenticated, user, navigate]);

  const requestsQuery = trpc.staff.getAllRequests.useQuery(
    {
      status: statusFilter === "all" ? undefined : statusFilter,
      search: debouncedSearch || undefined,
      limit: pageSize,
      offset: page * pageSize,
    },
    { enabled: isAuthenticated && (user?.role === "admin" || user?.role === "staff") }
  );

  // Query for export (get all matching records)
  const exportQuery = trpc.staff.getAllRequests.useQuery(
    {
      status: statusFilter === "all" ? undefined : statusFilter,
      search: debouncedSearch || undefined,
      limit: 1000,
      offset: 0,
    },
    { enabled: false }
  );

  const bulkUpdateMutation = trpc.staff.bulkUpdateStatus.useMutation({
    onSuccess: (data) => {
      toast.success(`Updated ${data.updated} request(s) successfully`);
      utils.staff.getAllRequests.invalidate();
      setSelectedIds([]);
      setBulkDialogOpen(false);
      setBulkNotes("");
    },
    onError: (error) => {
      toast.error(`Failed to update: ${error.message}`);
    },
  });

  const handlePrint = () => {
    window.print();
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const result = await exportQuery.refetch();
      const requests = result.data?.requests || [];
      
      const headers = [
        "Request #", "Status", "Full Name", "Email", "Phone",
        "Case Type", "Incident Date", "Delivery Method", "Created At"
      ];
      
      const csvContent = [
        headers.join(","),
        ...requests.map(r => [
          r.requestNumber,
          r.status,
          `"${r.fullName}"`,
          r.email,
          r.phone,
          r.caseType,
          r.incidentDate,
          r.deliveryMethod,
          new Date(r.createdAt).toLocaleDateString()
        ].join(","))
      ].join("\n");
      
      const blob = new Blob([csvContent], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `requests-${statusFilter}-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      
      toast.success("Export completed");
    } catch (error) {
      toast.error("Export failed");
    } finally {
      setIsExporting(false);
    }
  };

  const handleSelectAll = () => {
    const currentIds = requests.map(r => r.id);
    if (selectedIds.length === currentIds.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(currentIds);
    }
  };

  const handleSelectOne = (id: number) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleBulkUpdate = () => {
    if (selectedIds.length === 0) return;
    bulkUpdateMutation.mutate({
      requestIds: selectedIds,
      status: bulkStatus as any,
      statusNotes: bulkNotes || undefined,
    });
  };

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

  const requests = requestsQuery.data?.requests || [];
  const total = requestsQuery.data?.total || 0;
  const totalPages = Math.ceil(total / pageSize);

  const getStatusBadge = (status: string) => {
    const statusConfig = REQUEST_STATUSES.find(s => s.value === status);
    const colorMap: Record<string, string> = {
      pending: "bg-amber-100 text-amber-800 border-amber-200",
      processing: "bg-blue-100 text-blue-800 border-blue-200",
      ready: "bg-green-100 text-green-800 border-green-200",
      completed: "bg-slate-100 text-slate-800 border-slate-200",
      denied: "bg-red-100 text-red-800 border-red-200",
    };
    return (
      <Badge variant="outline" className={colorMap[status] || ""}>
        {statusConfig?.label || status}
      </Badge>
    );
  };

  return (
    <DashboardLayout>
      <div ref={printRef}>
        {/* Print Header */}
        <div className="hidden print:block mb-6">
          <div className="flex items-center gap-4 mb-4">
            <img src="/shpd-logo.png" alt="SHPD" className="w-16 h-20 object-contain" />
            <div>
              <h1 className="text-2xl font-bold">Shaker Heights Police Department</h1>
              <p className="text-muted-foreground">Records Request Report</p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            Generated: {new Date().toLocaleString()} | 
            Filter: {statusFilter === "all" ? "All Statuses" : REQUEST_STATUSES.find(s => s.value === statusFilter)?.label}
            {debouncedSearch && ` | Search: "${debouncedSearch}"`}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 print:hidden">
          <div>
            <h1 className="text-2xl font-bold">All Requests</h1>
            <p className="text-muted-foreground">Manage and process police report requests</p>
          </div>
          <div className="flex gap-2">
            {selectedIds.length > 0 && (
              <Button onClick={() => setBulkDialogOpen(true)} variant="default">
                <CheckSquare className="w-4 h-4 mr-2" />
                Update {selectedIds.length} Selected
              </Button>
            )}
            <Button onClick={handlePrint} variant="outline">
              <Printer className="w-4 h-4 mr-2" />
              Print
            </Button>
            <Button onClick={handleExport} variant="outline" disabled={isExporting}>
              {isExporting ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Download className="w-4 h-4 mr-2" />
              )}
              Export CSV
            </Button>
          </div>
        </div>

        {/* Filters */}
        <Card className="mb-6 print:hidden">
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search by request #, name, or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-48">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {REQUEST_STATUSES.map(status => (
                    <SelectItem key={status.value} value={status.value}>
                      {status.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Results Table */}
        <Card>
          <CardContent className="p-0">
            {requestsQuery.isLoading ? (
              <div className="p-6 space-y-4">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : requests.length === 0 ? (
              <div className="p-12 text-center">
                <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No requests found</h3>
                <p className="text-muted-foreground">
                  {debouncedSearch || statusFilter !== "all" 
                    ? "Try adjusting your filters" 
                    : "No requests have been submitted yet"}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12 print:hidden">
                        <Checkbox 
                          checked={selectedIds.length === requests.length && requests.length > 0}
                          onCheckedChange={handleSelectAll}
                        />
                      </TableHead>
                      <TableHead>Request #</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Requester</TableHead>
                      <TableHead className="hidden md:table-cell">Case Type</TableHead>
                      <TableHead className="hidden lg:table-cell">Incident Date</TableHead>
                      <TableHead className="hidden xl:table-cell">Delivery</TableHead>
                      <TableHead className="print:hidden">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requests.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell className="print:hidden">
                          <Checkbox 
                            checked={selectedIds.includes(request.id)}
                            onCheckedChange={() => handleSelectOne(request.id)}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm">{request.requestNumber}</span>
                          </div>
                        </TableCell>
                        <TableCell>{getStatusBadge(request.status)}</TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{request.fullName}</div>
                            <div className="text-sm text-muted-foreground">{request.email}</div>
                          </div>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          {CASE_TYPES.find(c => c.value === request.caseType)?.label || request.caseType}
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">
                          {new Date(request.incidentDate).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="hidden xl:table-cell capitalize">
                          {request.deliveryMethod}
                        </TableCell>
                        <TableCell className="print:hidden">
                          <Link href={`/staff/requests/${request.id}`}>
                            <Button variant="ghost" size="sm">
                              <Eye className="w-4 h-4 mr-1" />
                              View
                            </Button>
                          </Link>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 print:hidden">
            <p className="text-sm text-muted-foreground">
              Showing {page * pageSize + 1} - {Math.min((page + 1) * pageSize, total)} of {total} requests
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(p => Math.max(0, p - 1))}
                disabled={page === 0}
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Print Footer */}
        <div className="hidden print:block mt-8 pt-4 border-t text-center text-sm text-muted-foreground">
          <p>Shaker Heights Police Department - Records Division</p>
          <p>3355 Lee Road, Shaker Heights, OH 44120 | (216) 491-1200</p>
        </div>
      </div>

      {/* Bulk Update Dialog */}
      <Dialog open={bulkDialogOpen} onOpenChange={setBulkDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bulk Status Update</DialogTitle>
            <DialogDescription>
              Update the status of {selectedIds.length} selected request(s). This will send email notifications to all requesters.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">New Status</label>
              <Select value={bulkStatus} onValueChange={setBulkStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REQUEST_STATUSES.map(status => (
                    <SelectItem key={status.value} value={status.value}>
                      {status.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Notes (Optional)</label>
              <Textarea
                placeholder="Add notes about this status change..."
                value={bulkNotes}
                onChange={(e) => setBulkNotes(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBulkDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleBulkUpdate} 
              disabled={bulkUpdateMutation.isPending}
            >
              {bulkUpdateMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : null}
              Update {selectedIds.length} Request(s)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
