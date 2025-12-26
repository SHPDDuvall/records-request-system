import { useState, useEffect, useRef } from "react";
import { useLocation, useParams } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { 
  ArrowLeft, User, Mail, Phone, MapPin, Calendar, FileText, 
  Truck, Clock, Video, MessageSquare, Plus, Check, Loader2,
  AlertCircle, Edit, Save, Printer, Upload, Download, Trash2, File
} from "lucide-react";
import { Link } from "wouter";
import { REQUEST_STATUSES, CASE_TYPES, DELIVERY_METHODS, VIDEO_TYPES, RELATIONSHIP_OPTIONS } from "../../../shared/constants";

export default function RequestDetail() {
  const [, navigate] = useLocation();
  const params = useParams<{ id: string }>();
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const utils = trpc.useUtils();

  const [isEditingStatus, setIsEditingStatus] = useState(false);
  const [newStatus, setNewStatus] = useState("");
  const [statusNotes, setStatusNotes] = useState("");
  const [estimatedDate, setEstimatedDate] = useState("");
  const [newNote, setNewNote] = useState("");
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [fileDescription, setFileDescription] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const requestId = parseInt(params.id || "0");

  // Redirect to login if not authenticated or not staff
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate("/staff/login");
    } else if (!authLoading && isAuthenticated && user?.role !== "admin" && user?.role !== "staff") {
      navigate("/staff/login");
    }
  }, [authLoading, isAuthenticated, user, navigate]);

  const detailQuery = trpc.staff.getRequestDetails.useQuery(
    { id: requestId },
    { enabled: isAuthenticated && (user?.role === "admin" || user?.role === "staff") && requestId > 0 }
  );

  const updateStatusMutation = trpc.staff.updateStatus.useMutation({
    onSuccess: () => {
      toast.success("Status updated successfully");
      utils.staff.getRequestDetails.invalidate({ id: requestId });
      utils.staff.getStats.invalidate();
      setIsEditingStatus(false);
      setStatusNotes("");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update status");
    },
  });

  const addNoteMutation = trpc.staff.addNote.useMutation({
    onSuccess: () => {
      toast.success("Note added successfully");
      utils.staff.getRequestDetails.invalidate({ id: requestId });
      setNewNote("");
      setIsAddingNote(false);
    },
    onError: (error) => {
      toast.error(error.message || "Failed to add note");
    },
  });

  const uploadFileMutation = trpc.staff.uploadFile.useMutation({
    onSuccess: () => {
      toast.success("File uploaded successfully");
      utils.staff.getRequestDetails.invalidate({ id: requestId });
      setFileDescription("");
      setIsUploadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    },
    onError: (error) => {
      toast.error(error.message || "Failed to upload file");
      setIsUploadingFile(false);
    },
  });

  const deleteFileMutation = trpc.staff.deleteFile.useMutation({
    onSuccess: () => {
      toast.success("File deleted");
      utils.staff.getRequestDetails.invalidate({ id: requestId });
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete file");
    },
  });

  useEffect(() => {
    if (detailQuery.data) {
      setNewStatus(detailQuery.data.status);
      setEstimatedDate(detailQuery.data.estimatedReadyDate || "");
    }
  }, [detailQuery.data]);

  if (authLoading || detailQuery.isLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-96 w-full" />
        </div>
      </DashboardLayout>
    );
  }

  if (!isAuthenticated || (user?.role !== "admin" && user?.role !== "staff")) {
    return null;
  }

  if (detailQuery.error || !detailQuery.data) {
    return (
      <DashboardLayout>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>Request not found or failed to load.</AlertDescription>
        </Alert>
        <Link href="/staff/requests">
          <Button variant="outline" className="mt-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Requests
          </Button>
        </Link>
      </DashboardLayout>
    );
  }

  const request = detailQuery.data;

  const getStatusBadge = (status: string) => {
    const statusInfo = REQUEST_STATUSES.find(s => s.value === status);
    return (
      <Badge className={statusInfo?.color || "bg-gray-100 text-gray-800"}>
        {statusInfo?.label || status}
      </Badge>
    );
  };

  const getCaseTypeLabel = (caseType: string) => CASE_TYPES.find(t => t.value === caseType)?.label || caseType;
  const getDeliveryMethodLabel = (method: string) => DELIVERY_METHODS.find(d => d.value === method)?.label || method;
  const getRelationshipLabel = (rel: string) => RELATIONSHIP_OPTIONS.find(r => r.value === rel)?.label || rel;
  const getVideoTypeLabel = (type: string) => VIDEO_TYPES.find(v => v.value === type)?.label || type;

  const formatDate = (date: Date | string) => {
    const d = typeof date === "string" ? new Date(date) : date;
    return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  };

  const formatDateTime = (date: Date | string) => {
    const d = typeof date === "string" ? new Date(date) : date;
    return d.toLocaleString("en-US", { 
      month: "short", day: "numeric", year: "numeric",
      hour: "numeric", minute: "2-digit"
    });
  };

  const handleUpdateStatus = () => {
    updateStatusMutation.mutate({
      id: requestId,
      status: newStatus as any,
      statusNotes: statusNotes || undefined,
      estimatedReadyDate: estimatedDate || undefined,
    });
  };

  const handleAddNote = () => {
    if (!newNote.trim()) return;
    addNoteMutation.mutate({
      requestId,
      note: newNote,
      isInternal: true,
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File size must be less than 10MB");
      return;
    }

    setIsUploadingFile(true);

    try {
      // Convert file to base64
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = (reader.result as string).split(',')[1];
        uploadFileMutation.mutate({
          requestId,
          fileName: file.name,
          fileData: base64,
          fileType: file.type || 'application/octet-stream',
          fileSize: file.size,
          description: fileDescription || undefined,
        });
      };
      reader.onerror = () => {
        toast.error("Failed to read file");
        setIsUploadingFile(false);
      };
      reader.readAsDataURL(file);
    } catch (error) {
      toast.error("Failed to upload file");
      setIsUploadingFile(false);
    }
  };

  const handleDeleteFile = (fileId: number) => {
    if (confirm("Are you sure you want to delete this file?")) {
      deleteFileMutation.mutate({ id: fileId, requestId });
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const InfoRow = ({ icon: Icon, label, value }: { icon: any; label: string; value: string | React.ReactNode }) => (
    <div className="flex items-start gap-3 py-2">
      <Icon className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium break-words">{value || "—"}</p>
      </div>
    </div>
  );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Print Header - Only visible when printing */}
        <div className="hidden print:block mb-6 pb-4 border-b-2 border-gray-300">
          <div className="flex items-center gap-4">
            <img src="/shpd-logo.png" alt="SHPD" className="w-16 h-20 object-contain" />
            <div className="flex-1">
              <h1 className="text-xl font-bold">Shaker Heights Police Department</h1>
              <p className="text-sm text-gray-600">Records Division - Request Detail</p>
              <p className="text-xs text-gray-500 mt-1">3355 Lee Road, Shaker Heights, OH 44120 | (216) 491-1200</p>
            </div>
            <div className="text-right text-sm text-gray-600">
              <p>Printed: {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</p>
            </div>
          </div>
        </div>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
          <div className="flex items-center gap-4">
            <Link href="/staff/requests">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-bold font-mono">{request.requestNumber}</h1>
              <p className="text-muted-foreground">Submitted {formatDate(request.createdAt)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {getStatusBadge(request.status)}
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="w-4 h-4 mr-2" />
              Print
            </Button>
          </div>
        </div>

        {/* Print-only header info */}
        <div className="hidden print:flex print:items-center print:justify-between print:mb-4 print:pb-2 print:border-b print:border-gray-200">
          <div>
            <p className="text-sm text-gray-600">Request Number</p>
            <p className="text-lg font-mono font-bold">{request.requestNumber}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-600">Status</p>
            <p className="text-lg font-bold">{REQUEST_STATUSES.find(s => s.value === request.status)?.label || request.status}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Requester Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5" />
                  Requester Information
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <InfoRow icon={User} label="Full Name" value={request.fullName} />
                  <InfoRow icon={Calendar} label="Date of Birth" value={request.dateOfBirth} />
                  <InfoRow icon={Mail} label="Email" value={request.email} />
                  <InfoRow icon={Phone} label="Phone" value={request.phone} />
                  <div className="sm:col-span-2">
                    <InfoRow 
                      icon={MapPin} 
                      label="Address" 
                      value={`${request.streetAddress}, ${request.city}, ${request.state} ${request.zipCode}`} 
                    />
                  </div>
                  <InfoRow 
                    icon={User} 
                    label="Relationship to Incident" 
                    value={request.relationship === "other" ? request.relationshipOther : getRelationshipLabel(request.relationship)} 
                  />
                </div>
              </CardContent>
            </Card>

            {/* Incident Details */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Incident Details
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <InfoRow icon={FileText} label="Report Number" value={request.reportNumber || "Not provided"} />
                  <InfoRow icon={Calendar} label="Incident Date" value={request.incidentDate} />
                  <InfoRow icon={FileText} label="Case Type" value={getCaseTypeLabel(request.caseType)} />
                  <div className="sm:col-span-2">
                    <InfoRow 
                      icon={MapPin} 
                      label="Incident Location" 
                      value={request.incidentStreet 
                        ? `${request.incidentStreet}, ${request.incidentCity}, ${request.incidentState} ${request.incidentZip || ""}`
                        : `${request.incidentCity}, ${request.incidentState}`
                      } 
                    />
                  </div>
                  {request.caseDescription && (
                    <div className="sm:col-span-2">
                      <p className="text-xs text-muted-foreground mb-1">Additional Details</p>
                      <p className="text-sm bg-muted p-3 rounded-lg">{request.caseDescription}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Delivery Options */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Truck className="w-5 h-5" />
                  Delivery Options
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <InfoRow icon={Truck} label="Delivery Method" value={getDeliveryMethodLabel(request.deliveryMethod)} />
                  <InfoRow icon={FileText} label="Number of Copies" value={request.numberOfCopies.toString()} />
                  <InfoRow icon={Clock} label="Processing" value={request.expedited ? "Expedited (2-3 days)" : "Standard (5-7 days)"} />
                </div>
              </CardContent>
            </Card>

            {/* Video Requests */}
            {request.videoRequests && request.videoRequests.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Video className="w-5 h-5" />
                    Video Requests ({request.videoRequests.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {request.videoRequests.map((video, index) => (
                    <div key={video.id} className="p-4 border rounded-lg">
                      <div className="flex items-start justify-between mb-2">
                        <Badge variant="secondary">{getVideoTypeLabel(video.videoType)}</Badge>
                        {getStatusBadge(video.status)}
                      </div>
                      {video.videoDescription && (
                        <p className="text-sm text-muted-foreground mb-2">{video.videoDescription}</p>
                      )}
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {video.videoDateStart && (
                          <p><span className="text-muted-foreground">Date Range:</span> {video.videoDateStart} - {video.videoDateEnd || "N/A"}</p>
                        )}
                        {video.vehicleNumber && (
                          <p><span className="text-muted-foreground">Vehicle:</span> {video.vehicleNumber}</p>
                        )}
                        {video.officerName && (
                          <p><span className="text-muted-foreground">Officer:</span> {video.officerName}</p>
                        )}
                        {video.officerBadgeNumber && (
                          <p><span className="text-muted-foreground">Badge #:</span> {video.officerBadgeNumber}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Notes */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="w-5 h-5" />
                    Internal Notes
                  </CardTitle>
                  <Button variant="outline" size="sm" onClick={() => setIsAddingNote(true)} className="print:hidden">
                    <Plus className="w-4 h-4 mr-1" />
                    Add Note
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {isAddingNote && (
                  <div className="mb-4 p-4 border rounded-lg bg-muted/50">
                    <Textarea
                      placeholder="Enter your note..."
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      rows={3}
                    />
                    <div className="flex justify-end gap-2 mt-2">
                      <Button variant="ghost" size="sm" onClick={() => { setIsAddingNote(false); setNewNote(""); }}>
                        Cancel
                      </Button>
                      <Button size="sm" onClick={handleAddNote} disabled={addNoteMutation.isPending || !newNote.trim()}>
                        {addNoteMutation.isPending && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
                        Save Note
                      </Button>
                    </div>
                  </div>
                )}

                {request.notes && request.notes.length > 0 ? (
                  <div className="space-y-3">
                    {request.notes.map((note) => (
                      <div key={note.id} className="p-3 border rounded-lg">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-sm font-medium">{note.staffName}</p>
                          <p className="text-xs text-muted-foreground">{formatDateTime(note.createdAt)}</p>
                        </div>
                        <p className="text-sm text-muted-foreground">{note.note}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">No notes yet</p>
                )}
              </CardContent>
            </Card>

            {/* File Attachments */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <File className="w-5 h-5" />
                    File Attachments
                  </CardTitle>
                  <div className="print:hidden">
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileUpload}
                      className="hidden"
                      accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif"
                    />
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploadingFile || uploadFileMutation.isPending}
                    >
                      {(isUploadingFile || uploadFileMutation.isPending) ? (
                        <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                      ) : (
                        <Upload className="w-4 h-4 mr-1" />
                      )}
                      Upload File
                    </Button>
                  </div>
                </div>
                <CardDescription>Upload completed reports or supporting documents (max 10MB)</CardDescription>
              </CardHeader>
              <CardContent>
                {request.attachments && request.attachments.length > 0 ? (
                  <div className="space-y-3">
                    {request.attachments.map((file) => (
                      <div key={file.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3 min-w-0">
                          <File className="w-8 h-8 text-muted-foreground flex-shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{file.fileName}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatFileSize(file.fileSize)} • {file.uploadedBy} • {formatDateTime(file.createdAt)}
                            </p>
                            {file.description && (
                              <p className="text-xs text-muted-foreground mt-1">{file.description}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 print:hidden">
                          <a href={file.fileUrl} target="_blank" rel="noopener noreferrer">
                            <Button variant="ghost" size="sm">
                              <Download className="w-4 h-4" />
                            </Button>
                          </a>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => handleDeleteFile(file.id)}
                            disabled={deleteFileMutation.isPending}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">No files attached yet</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar - hidden when printing */}
          <div className="space-y-6 print:hidden">
            {/* Status Update */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Edit className="w-5 h-5" />
                  Update Status
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Current Status</Label>
                  <Select value={newStatus} onValueChange={setNewStatus}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {REQUEST_STATUSES.map((status) => (
                        <SelectItem key={status.value} value={status.value}>
                          {status.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Estimated Ready Date</Label>
                  <Input
                    type="date"
                    value={estimatedDate}
                    onChange={(e) => setEstimatedDate(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Status Notes (optional)</Label>
                  <Textarea
                    placeholder="Add notes about this status change..."
                    value={statusNotes}
                    onChange={(e) => setStatusNotes(e.target.value)}
                    rows={3}
                  />
                </div>

                <Button 
                  className="w-full" 
                  onClick={handleUpdateStatus}
                  disabled={updateStatusMutation.isPending}
                >
                  {updateStatusMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  <Save className="w-4 h-4 mr-2" />
                  Update Status
                </Button>
              </CardContent>
            </Card>

            {/* Quick Info */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Info</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Request ID</span>
                  <span className="font-mono">{request.id}</span>
                </div>
                <Separator />
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Created</span>
                  <span>{formatDate(request.createdAt)}</span>
                </div>
                <Separator />
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Last Updated</span>
                  <span>{formatDate(request.updatedAt)}</span>
                </div>
                <Separator />
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Est. Ready</span>
                  <span>{request.estimatedReadyDate || "TBD"}</span>
                </div>
                {request.statusNotes && (
                  <>
                    <Separator />
                    <div className="text-sm">
                      <span className="text-muted-foreground block mb-1">Status Notes</span>
                      <p className="text-xs bg-muted p-2 rounded">{request.statusNotes}</p>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
