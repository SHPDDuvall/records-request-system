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
import { 
  Search, Filter, ChevronLeft, ChevronRight, FileText, 
  Calendar, User, Loader2, Eye, Video, Printer, Download
} from "lucide-react";
import { Link } from "wouter";
import { REQUEST_STATUSES, CASE_TYPES } from "../../../shared/constants";

export default function StaffRequests() {
  const [, navigate] = useLocation();
  const searchString = useSearch();
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const printRef = useRef<HTMLDivElement>(null);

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

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Reset page when filters change
  useEffect(() => {
    setPage(0);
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
      limit: 1000, // Get up to 1000 records for export
      offset: 0,
    },
    { enabled: false } // Only fetch when explicitly triggered
  );

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = async () => {
    setIsExporting(true);
    try {
      const result = await exportQuery.refetch();
      const data = result.data?.requests || [];
      
      if (data.length === 0) {
        alert("No records to export");
        return;
      }

      // Create CSV content
      const headers = [
        "Request Number",
        "Full Name",
        "Email",
        "Phone",
        "Case Type",
        "Report Number",
        "Incident Date",
        "Delivery Method",
        "Status",
        "Submitted Date",
        "Estimated Ready Date",
        "Status Notes"
      ];

      const rows = data.map(request => [
        request.requestNumber,
        request.fullName,
        request.email,
        request.phone || "",
        getCaseTypeLabel(request.caseType),
        request.reportNumber || "",
        formatDateForExport(request.incidentDate),
        request.deliveryMethod,
        REQUEST_STATUSES.find(s => s.value === request.status)?.label || request.status,
        formatDateForExport(request.createdAt),
        request.estimatedReadyDate ? formatDateForExport(request.estimatedReadyDate) : "",
        request.statusNotes || ""
      ]);

      const csvContent = [
        headers.join(","),
        ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      ].join("\n");

      // Download CSV
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", `shpd-requests-${new Date().toISOString().split("T")[0]}.csv`);
      link.style.visibility = "hidden";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error("Export failed:", error);
      alert("Failed to export data. Please try again.");
    } finally {
      setIsExporting(false);
    }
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
    const statusInfo = REQUEST_STATUSES.find(s => s.value === status);
    return (
      <Badge className={statusInfo?.color || "bg-gray-100 text-gray-800"}>
        {statusInfo?.label || status}
      </Badge>
    );
  };

  const getCaseTypeLabel = (caseType: string) => {
    return CASE_TYPES.find(t => t.value === caseType)?.label || caseType;
  };

  const formatDate = (date: Date | string) => {
    const d = typeof date === "string" ? new Date(date) : date;
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  const formatDateForExport = (date: Date | string) => {
    const d = typeof date === "string" ? new Date(date) : date;
    return d.toISOString().split("T")[0];
  };

  const getFilterDescription = () => {
    const parts = [];
    if (statusFilter !== "all") {
      const statusLabel = REQUEST_STATUSES.find(s => s.value === statusFilter)?.label || statusFilter;
      parts.push(`Status: ${statusLabel}`);
    }
    if (debouncedSearch) {
      parts.push(`Search: "${debouncedSearch}"`);
    }
    return parts.length > 0 ? parts.join(" | ") : "All Requests";
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="print:hidden">
          <h1 className="text-2xl font-bold">All Requests</h1>
          <p className="text-muted-foreground">Manage police report requests</p>
        </div>

        {/* Filters */}
        <Card className="print:hidden">
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by request number, name, or email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="w-full sm:w-48">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                    <Filter className="w-4 h-4 mr-2" />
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
          </CardContent>
        </Card>

        {/* Results */}
        <Card ref={printRef}>
          {/* Print Header - Only visible when printing */}
          <div className="hidden print:block px-6 py-4 border-b-2 border-gray-300">
            <div className="flex items-center gap-4">
              <img src="/shpd-logo.png" alt="SHPD" className="w-16 h-20 object-contain" />
              <div className="flex-1">
                <h1 className="text-xl font-bold">Shaker Heights Police Department</h1>
                <p className="text-sm text-gray-600">Records Division - Request Report</p>
                <p className="text-xs text-gray-500 mt-1">3355 Lee Road, Shaker Heights, OH 44120 | (216) 491-1200</p>
              </div>
              <div className="text-right text-sm text-gray-600">
                <p>Generated: {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</p>
                <p className="text-xs mt-1">{getFilterDescription()}</p>
              </div>
            </div>
          </div>

          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="print:text-lg">Requests</CardTitle>
                <CardDescription className="print:text-sm print:text-gray-600">
                  {requestsQuery.isLoading ? (
                    "Loading..."
                  ) : (
                    `Showing ${requests.length} of ${total} requests`
                  )}
                </CardDescription>
              </div>
              <div className="flex items-center gap-2 print:hidden">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handlePrint}
                  disabled={requests.length === 0}
                >
                  <Printer className="w-4 h-4 mr-2" />
                  Print
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleExportCSV}
                  disabled={requests.length === 0 || isExporting}
                >
                  {isExporting ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4 mr-2" />
                  )}
                  Export CSV
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {requestsQuery.isLoading ? (
              <div className="space-y-4 print:hidden">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center gap-4 py-3 border-b">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-6 w-20 ml-auto" />
                  </div>
                ))}
              </div>
            ) : requests.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground print:hidden">
                <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-medium">No requests found</p>
                <p className="text-sm">Try adjusting your search or filter criteria</p>
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto print:block">
                  <Table>
                    <TableHeader>
                      <TableRow className="print:border-b-2 print:border-gray-300">
                        <TableHead className="print:text-xs print:font-bold print:text-gray-700">Request #</TableHead>
                        <TableHead className="print:text-xs print:font-bold print:text-gray-700">Requester</TableHead>
                        <TableHead className="print:text-xs print:font-bold print:text-gray-700">Case Type</TableHead>
                        <TableHead className="print:text-xs print:font-bold print:text-gray-700">Incident Date</TableHead>
                        <TableHead className="print:text-xs print:font-bold print:text-gray-700">Submitted</TableHead>
                        <TableHead className="print:text-xs print:font-bold print:text-gray-700">Status</TableHead>
                        <TableHead className="text-right print:hidden">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {requests.map((request) => (
                        <TableRow key={request.id} className="print:border-b print:border-gray-200">
                          <TableCell className="font-mono text-sm print:text-xs print:py-2">
                            {request.requestNumber}
                          </TableCell>
                          <TableCell className="print:py-2">
                            <div>
                              <p className="font-medium print:text-xs">{request.fullName}</p>
                              <p className="text-xs text-muted-foreground print:text-gray-500">{request.email}</p>
                            </div>
                          </TableCell>
                          <TableCell className="print:text-xs print:py-2">{getCaseTypeLabel(request.caseType)}</TableCell>
                          <TableCell className="print:text-xs print:py-2">{formatDate(request.incidentDate)}</TableCell>
                          <TableCell className="print:text-xs print:py-2">{formatDate(request.createdAt)}</TableCell>
                          <TableCell className="print:py-2">
                            <span className="print:text-xs print:font-medium">
                              {getStatusBadge(request.status)}
                            </span>
                          </TableCell>
                          <TableCell className="text-right print:hidden">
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

                {/* Mobile Cards */}
                <div className="md:hidden space-y-4 print:hidden">
                  {requests.map((request) => (
                    <Link key={request.id} href={`/staff/requests/${request.id}`}>
                      <div className="p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                        <div className="flex items-start justify-between mb-2">
                          <p className="font-mono text-sm font-medium">{request.requestNumber}</p>
                          {getStatusBadge(request.status)}
                        </div>
                        <p className="font-medium">{request.fullName}</p>
                        <p className="text-sm text-muted-foreground">{request.email}</p>
                        <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <FileText className="w-3 h-3" />
                            {getCaseTypeLabel(request.caseType)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {formatDate(request.createdAt)}
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between mt-6 pt-4 border-t print:hidden">
                    <p className="text-sm text-muted-foreground">
                      Page {page + 1} of {totalPages}
                    </p>
                    <div className="flex items-center gap-2">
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
              </>
            )}
          </CardContent>

          {/* Print Footer */}
          <div className="hidden print:block px-6 py-3 border-t-2 border-gray-200 text-center">
            <p className="text-xs text-gray-500">
              This report is confidential and intended for authorized personnel only.
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Page 1 of 1 | Generated by SHPD Records Management System
            </p>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
