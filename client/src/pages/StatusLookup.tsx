import { useState, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Search, AlertCircle, Check, Loader2, Clock, FileText, Truck, Calendar, Mail, User, Printer } from "lucide-react";
import { REQUEST_STATUSES, CASE_TYPES, DELIVERY_METHODS } from "../../../shared/constants";

const STATUS_STEPS = [
  { key: "pending", label: "Pending", description: "Request received and awaiting review" },
  { key: "processing", label: "Processing", description: "Report being located and prepared" },
  { key: "ready", label: "Ready", description: "Report ready for pickup/delivery" },
  { key: "completed", label: "Completed", description: "Request fulfilled" },
];

export default function StatusLookup() {
  const [requestNumber, setRequestNumber] = useState("");
  const [searchedNumber, setSearchedNumber] = useState("");
  const printRef = useRef<HTMLDivElement>(null);

  const statusQuery = trpc.requests.lookupStatus.useQuery(
    { requestNumber: searchedNumber },
    { enabled: !!searchedNumber, retry: false }
  );

  const handleSearch = () => {
    if (requestNumber.trim()) {
      setSearchedNumber(requestNumber.trim().toUpperCase());
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const getStatusIndex = (status: string) => STATUS_STEPS.findIndex((s) => s.key === status);

  const formatDate = (dateStr: string | Date) => {
    const date = typeof dateStr === "string" ? new Date(dateStr) : dateStr;
    return date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  };

  const getCaseTypeLabel = (caseType: string) => CASE_TYPES.find((t) => t.value === caseType)?.label || caseType;
  const getDeliveryMethodLabel = (method: string) => DELIVERY_METHODS.find((d) => d.value === method)?.label || method;
  const getStatusInfo = (status: string) => REQUEST_STATUSES.find((s) => s.value === status);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Card>
          <CardHeader className="print:hidden">
            <CardTitle className="flex items-center gap-2">
              <Search className="w-5 h-5" />
              Check Request Status
            </CardTitle>
            <CardDescription>
              Enter your request number to check the current status of your police report request.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-col sm:flex-row gap-3 print:hidden">
              <div className="flex-1">
                <Input
                  type="text"
                  value={requestNumber}
                  onChange={(e) => setRequestNumber(e.target.value.toUpperCase())}
                  placeholder="Enter request number (e.g., PRR-12345678-ABCD)"
                  onKeyDown={(e) => { if (e.key === "Enter") handleSearch(); }}
                  className="font-mono"
                />
              </div>
              <Button onClick={handleSearch} disabled={statusQuery.isLoading || !requestNumber.trim()}>
                {statusQuery.isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Search className="w-4 h-4 mr-2" />}
                {statusQuery.isLoading ? "Searching..." : "Check Status"}
              </Button>
            </div>

            {statusQuery.error && (
              <Alert variant="destructive" className="print:hidden">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {statusQuery.error.message === "No request found with that number" 
                    ? "No request found with that number. Please check and try again."
                    : "Failed to look up request. Please try again."}
                </AlertDescription>
              </Alert>
            )}

            {statusQuery.data && (
              <div ref={printRef} className="bg-card border rounded-xl overflow-hidden print:border-2 print:border-gray-300">
                {/* Print Header - Only visible when printing */}
                <div className="hidden print:block px-6 py-4 border-b-2 border-gray-300 bg-gray-100">
                  <div className="flex items-center gap-4">
                    <img src="/shpd-logo.png" alt="SHPD" className="w-16 h-20 object-contain" />
                    <div>
                      <h1 className="text-xl font-bold">Shaker Heights Police Department</h1>
                      <p className="text-sm text-gray-600">Records Division - Request Status</p>
                      <p className="text-xs text-gray-500 mt-1">3355 Lee Road, Shaker Heights, OH 44120 | (216) 491-1200</p>
                    </div>
                  </div>
                </div>

                {/* Header */}
                <div className="bg-muted px-6 py-4 border-b print:bg-white print:border-b-2 print:border-gray-200">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <p className="text-sm text-muted-foreground print:text-gray-600">Request Number</p>
                      <p className="text-lg font-mono font-bold">{statusQuery.data.requestNumber}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={`${getStatusInfo(statusQuery.data.status)?.color || "bg-gray-100 text-gray-800"} print:bg-gray-200 print:text-gray-800`}>
                        {getStatusInfo(statusQuery.data.status)?.label || statusQuery.data.status}
                      </Badge>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={handlePrint}
                        className="print:hidden"
                      >
                        <Printer className="w-4 h-4 mr-2" />
                        Print
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Status Progress */}
                <div className="px-6 py-6 print:py-4">
                  <h4 className="text-sm font-semibold text-muted-foreground mb-4 print:text-gray-700">Request Progress</h4>
                  <div className="flex items-center justify-between">
                    {STATUS_STEPS.map((step, index) => {
                      const currentIndex = getStatusIndex(statusQuery.data!.status);
                      const isCompleted = index < currentIndex;
                      const isCurrent = index === currentIndex;

                      return (
                        <div key={step.key} className="flex items-center">
                          <div className="flex flex-col items-center">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold transition-colors print:border-2 ${
                              isCompleted ? "bg-emerald-500 text-white print:bg-gray-800 print:text-white print:border-gray-800" :
                              isCurrent ? "bg-primary text-primary-foreground print:bg-gray-600 print:text-white print:border-gray-600" : "bg-muted text-muted-foreground print:bg-white print:text-gray-400 print:border-gray-300"
                            }`}>
                              {isCompleted ? <Check className="w-5 h-5" /> : index + 1}
                            </div>
                            <span className={`mt-2 text-xs font-medium text-center ${
                              isCompleted || isCurrent ? "text-foreground print:text-gray-800" : "text-muted-foreground print:text-gray-400"
                            }`}>{step.label}</span>
                          </div>
                          {index < STATUS_STEPS.length - 1 && (
                            <div className={`w-8 sm:w-16 h-1 mx-1 sm:mx-2 rounded print:h-0.5 ${
                              isCompleted ? "bg-emerald-500 print:bg-gray-800" : "bg-muted print:bg-gray-300"
                            }`} />
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-sm text-muted-foreground text-center mt-4 print:text-gray-600">
                    {STATUS_STEPS.find((s) => s.key === statusQuery.data!.status)?.description}
                  </p>
                </div>

                {/* Request Details */}
                <div className="px-6 py-4 border-t bg-muted/50 print:bg-gray-50 print:border-t-2 print:border-gray-200">
                  <h4 className="text-sm font-semibold text-muted-foreground mb-3 print:text-gray-700">Request Details</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 print:gap-3">
                    <div className="flex items-start gap-3">
                      <User className="w-4 h-4 text-muted-foreground mt-0.5 print:text-gray-500" />
                      <div>
                        <p className="text-xs text-muted-foreground print:text-gray-500">Requester</p>
                        <p className="text-sm font-medium print:text-gray-800">{statusQuery.data.fullName}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Mail className="w-4 h-4 text-muted-foreground mt-0.5 print:text-gray-500" />
                      <div>
                        <p className="text-xs text-muted-foreground print:text-gray-500">Email</p>
                        <p className="text-sm font-medium print:text-gray-800">{statusQuery.data.email}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <FileText className="w-4 h-4 text-muted-foreground mt-0.5 print:text-gray-500" />
                      <div>
                        <p className="text-xs text-muted-foreground print:text-gray-500">Case Type</p>
                        <p className="text-sm font-medium print:text-gray-800">{getCaseTypeLabel(statusQuery.data.caseType)}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Calendar className="w-4 h-4 text-muted-foreground mt-0.5 print:text-gray-500" />
                      <div>
                        <p className="text-xs text-muted-foreground print:text-gray-500">Incident Date</p>
                        <p className="text-sm font-medium print:text-gray-800">{formatDate(statusQuery.data.incidentDate)}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Clock className="w-4 h-4 text-muted-foreground mt-0.5 print:text-gray-500" />
                      <div>
                        <p className="text-xs text-muted-foreground print:text-gray-500">Submitted</p>
                        <p className="text-sm font-medium print:text-gray-800">{formatDate(statusQuery.data.createdAt)}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Clock className="w-4 h-4 text-muted-foreground mt-0.5 print:text-gray-500" />
                      <div>
                        <p className="text-xs text-muted-foreground print:text-gray-500">Estimated Ready Date</p>
                        <p className="text-sm font-medium print:text-gray-800">
                          {statusQuery.data.estimatedReadyDate ? formatDate(statusQuery.data.estimatedReadyDate) : "TBD"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Truck className="w-4 h-4 text-muted-foreground mt-0.5 print:text-gray-500" />
                      <div>
                        <p className="text-xs text-muted-foreground print:text-gray-500">Delivery Method</p>
                        <p className="text-sm font-medium print:text-gray-800">{getDeliveryMethodLabel(statusQuery.data.deliveryMethod)}</p>
                      </div>
                    </div>
                  </div>

                  {statusQuery.data.statusNotes && (
                    <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg print:bg-gray-100 print:border-gray-300">
                      <p className="text-xs text-amber-800 font-semibold mb-1 print:text-gray-700">Notes</p>
                      <p className="text-sm text-amber-700 print:text-gray-600">{statusQuery.data.statusNotes}</p>
                    </div>
                  )}
                </div>

                {/* Print Footer - Only visible when printing */}
                <div className="hidden print:block px-6 py-3 border-t-2 border-gray-200 bg-gray-50 text-center">
                  <p className="text-xs text-gray-500">
                    Printed on {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    This document is for informational purposes only. For official records, please contact the Records Division.
                  </p>
                </div>
              </div>
            )}

            {!statusQuery.data && !statusQuery.error && !statusQuery.isLoading && searchedNumber && (
              <div className="text-center py-8 text-muted-foreground print:hidden">
                <Search className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Enter your request number above to check status</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
