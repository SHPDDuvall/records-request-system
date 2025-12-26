import { useState, useCallback } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { 
  Check, AlertCircle, Info, Printer, Plus, X, 
  User, FileText, Truck, Video, ClipboardCheck, Loader2,
  Building, Mail, FileDigit
} from "lucide-react";
import { US_STATES, RELATIONSHIP_OPTIONS, CASE_TYPES, VIDEO_TYPES, DELIVERY_METHODS } from "../../../shared/constants";

interface RequesterInfo {
  fullName: string;
  dateOfBirth: string;
  email: string;
  phone: string;
  streetAddress: string;
  city: string;
  state: string;
  zipCode: string;
  relationship: string;
  relationshipOther: string;
}

interface IncidentDetails {
  reportNumber: string;
  incidentDate: string;
  incidentStreet: string;
  incidentCity: string;
  incidentState: string;
  incidentZip: string;
  caseType: string;
  caseDescription: string;
}

interface DeliveryOptions {
  deliveryMethod: "pickup" | "mail" | "email";
  expedited: boolean;
  numberOfCopies: number;
}

interface VideoRequest {
  videoType: "dashcam" | "bodycam" | "surveillance" | "interview" | "other";
  videoTypeOther: string;
  videoDescription: string;
  videoDateStart: string;
  videoDateEnd: string;
  videoTimeStart: string;
  videoTimeEnd: string;
  vehicleNumber: string;
  officerName: string;
  officerBadgeNumber: string;
}

const STEPS = [
  { num: 1, label: "Requester Info", icon: User },
  { num: 2, label: "Incident Details", icon: FileText },
  { num: 3, label: "Delivery Options", icon: Truck },
  { num: 4, label: "Video Request", icon: Video },
  { num: 5, label: "Review & Submit", icon: ClipboardCheck },
];

export default function RequestForm() {
  const [, navigate] = useLocation();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [requestNumber, setRequestNumber] = useState("");
  const [estimatedReadyDate, setEstimatedReadyDate] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const [requesterInfo, setRequesterInfo] = useState<RequesterInfo>({
    fullName: "",
    dateOfBirth: "",
    email: "",
    phone: "",
    streetAddress: "",
    city: "",
    state: "",
    zipCode: "",
    relationship: "",
    relationshipOther: "",
  });

  const [incidentDetails, setIncidentDetails] = useState<IncidentDetails>({
    reportNumber: "",
    incidentDate: "",
    incidentStreet: "",
    incidentCity: "",
    incidentState: "",
    incidentZip: "",
    caseType: "",
    caseDescription: "",
  });

  const [deliveryOptions, setDeliveryOptions] = useState<DeliveryOptions>({
    deliveryMethod: "pickup",
    expedited: false,
    numberOfCopies: 1,
  });

  const [videoRequests, setVideoRequests] = useState<VideoRequest[]>([]);
  const [includeVideoRequest, setIncludeVideoRequest] = useState(false);

  const submitMutation = trpc.requests.submit.useMutation({
    onSuccess: (data) => {
      setRequestNumber(data.requestNumber);
      setEstimatedReadyDate(data.estimatedReadyDate);
      setIsSubmitted(true);
    },
  });

  // Validation functions
  const validateEmail = (email: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const validatePhone = (phone: string): boolean => phone.replace(/\D/g, "").length === 10;
  const validateZip = (zip: string): boolean => /^\d{5}(-\d{4})?$/.test(zip);

  const formatPhone = (value: string): string => {
    const cleaned = value.replace(/\D/g, "");
    if (cleaned.length <= 3) return cleaned;
    if (cleaned.length <= 6) return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3)}`;
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6, 10)}`;
  };

  const validateStep1 = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};
    if (!requesterInfo.fullName.trim()) newErrors.fullName = "Full name is required";
    if (!requesterInfo.dateOfBirth) newErrors.dateOfBirth = "Date of birth is required";
    if (!requesterInfo.email.trim()) newErrors.email = "Email address is required";
    else if (!validateEmail(requesterInfo.email)) newErrors.email = "Please enter a valid email address";
    if (!requesterInfo.phone.trim()) newErrors.phone = "Phone number is required";
    else if (!validatePhone(requesterInfo.phone)) newErrors.phone = "Please enter a valid 10-digit phone number";
    if (!requesterInfo.streetAddress.trim()) newErrors.streetAddress = "Street address is required";
    if (!requesterInfo.city.trim()) newErrors.city = "City is required";
    if (!requesterInfo.state) newErrors.state = "State is required";
    if (!requesterInfo.zipCode.trim()) newErrors.zipCode = "ZIP code is required";
    else if (!validateZip(requesterInfo.zipCode)) newErrors.zipCode = "Please enter a valid ZIP code";
    if (!requesterInfo.relationship) newErrors.relationship = "Relationship to incident is required";
    if (requesterInfo.relationship === "other" && !requesterInfo.relationshipOther.trim()) {
      newErrors.relationshipOther = "Please specify your relationship";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [requesterInfo]);

  const validateStep2 = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};
    if (!incidentDetails.incidentDate) newErrors.incidentDate = "Incident date is required";
    if (!incidentDetails.incidentCity.trim()) newErrors.incidentCity = "Incident city is required";
    if (!incidentDetails.incidentState) newErrors.incidentState = "Incident state is required";
    if (!incidentDetails.caseType) newErrors.caseType = "Case type is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [incidentDetails]);

  const handleBlur = (field: string) => setTouched((prev) => ({ ...prev, [field]: true }));

  const handleRequesterChange = (field: keyof RequesterInfo, value: string) => {
    if (field === "phone") value = formatPhone(value);
    setRequesterInfo((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => { const n = { ...prev }; delete n[field]; return n; });
  };

  const handleIncidentChange = (field: keyof IncidentDetails, value: string) => {
    setIncidentDetails((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => { const n = { ...prev }; delete n[field]; return n; });
  };

  const handleDeliveryChange = (field: keyof DeliveryOptions, value: string | boolean | number) => {
    setDeliveryOptions((prev) => ({ ...prev, [field]: value }));
  };

  const addVideoRequest = () => {
    setVideoRequests((prev) => [...prev, {
      videoType: "dashcam",
      videoTypeOther: "",
      videoDescription: "",
      videoDateStart: "",
      videoDateEnd: "",
      videoTimeStart: "",
      videoTimeEnd: "",
      vehicleNumber: "",
      officerName: "",
      officerBadgeNumber: "",
    }]);
  };

  const removeVideoRequest = (index: number) => {
    setVideoRequests((prev) => prev.filter((_, i) => i !== index));
  };

  const updateVideoRequest = (index: number, field: keyof VideoRequest, value: string) => {
    setVideoRequests((prev) => prev.map((req, i) => i === index ? { ...req, [field]: value } : req));
  };

  const nextStep = () => {
    if (currentStep === 1 && validateStep1()) { setCurrentStep(2); setTouched({}); }
    else if (currentStep === 2 && validateStep2()) { setCurrentStep(3); setTouched({}); }
    else if (currentStep === 3) { setCurrentStep(4); }
    else if (currentStep === 4) { setCurrentStep(5); }
  };

  const prevStep = () => {
    if (currentStep > 1) { setCurrentStep(currentStep - 1); setErrors({}); setTouched({}); }
  };

  const goToStep = (step: number) => { setCurrentStep(step); setErrors({}); setTouched({}); };

  const handleSubmit = async () => {
    if (!termsAccepted) {
      setErrors({ terms: "You must accept the terms and conditions" });
      return;
    }

    const videoReqs = includeVideoRequest && videoRequests.length > 0 
      ? videoRequests.map(v => ({
          ...v,
          videoTypeOther: v.videoType === "other" ? v.videoTypeOther : undefined,
        }))
      : undefined;

    submitMutation.mutate({
      requesterInfo,
      incidentDetails,
      deliveryOptions,
      videoRequests: videoReqs,
    });
  };

  const handlePrint = () => window.print();

  const handleStartNew = () => {
    setCurrentStep(1);
    setIsSubmitted(false);
    setRequestNumber("");
    setTermsAccepted(false);
    setErrors({});
    setTouched({});
    setRequesterInfo({ fullName: "", dateOfBirth: "", email: "", phone: "", streetAddress: "", city: "", state: "", zipCode: "", relationship: "", relationshipOther: "" });
    setIncidentDetails({ reportNumber: "", incidentDate: "", incidentStreet: "", incidentCity: "", incidentState: "", incidentZip: "", caseType: "", caseDescription: "" });
    setDeliveryOptions({ deliveryMethod: "pickup", expedited: false, numberOfCopies: 1 });
    setVideoRequests([]);
    setIncludeVideoRequest(false);
  };

  const inputClasses = (hasError: boolean) =>
    `w-full ${hasError ? "border-red-500 focus:ring-red-200 focus:border-red-500" : ""}`;

  // Step Indicator Component
  const StepIndicator = () => (
    <div className="mb-8">
      <div className="flex items-center justify-between max-w-3xl mx-auto">
        {STEPS.map((step, index) => {
          const Icon = step.icon;
          return (
            <div key={step.num} className="flex items-center">
              <div className="flex flex-col items-center">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                  currentStep > step.num ? "bg-emerald-500 text-white" :
                  currentStep === step.num ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                }`}>
                  {currentStep > step.num ? <Check className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
                </div>
                <span className={`mt-2 text-xs font-medium text-center hidden sm:block ${
                  currentStep >= step.num ? "text-foreground" : "text-muted-foreground"
                }`}>{step.label}</span>
              </div>
              {index < STEPS.length - 1 && (
                <div className={`w-8 sm:w-16 h-1 mx-1 sm:mx-2 rounded ${
                  currentStep > step.num ? "bg-emerald-500" : "bg-muted"
                }`} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  // Form Field Component
  const FormField = ({ label, required, error, hint, children }: { label: string; required?: boolean; error?: string; hint?: string; children: React.ReactNode }) => (
    <div className="space-y-2">
      <Label className="text-sm font-semibold">
        {label}{required && <span className="text-red-500 ml-1">*</span>}
      </Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p className="text-xs text-red-600 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{error}</p>}
    </div>
  );

  // Step 1: Requester Information
  const Step1RequesterInfo = () => (
    <div className="space-y-6">
      <Alert className="bg-blue-50 border-blue-200">
        <Info className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-700">
          Please provide your contact information. This will be used to process your request and notify you when your report is ready.
        </AlertDescription>
      </Alert>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField label="Full Name" required error={touched.fullName ? errors.fullName : undefined}>
          <Input value={requesterInfo.fullName} onChange={(e) => handleRequesterChange("fullName", e.target.value)} onBlur={() => handleBlur("fullName")} className={inputClasses(!!errors.fullName && !!touched.fullName)} placeholder="Enter your full legal name" />
        </FormField>
        <FormField label="Date of Birth" required error={touched.dateOfBirth ? errors.dateOfBirth : undefined}>
          <Input type="date" value={requesterInfo.dateOfBirth} onChange={(e) => handleRequesterChange("dateOfBirth", e.target.value)} onBlur={() => handleBlur("dateOfBirth")} className={inputClasses(!!errors.dateOfBirth && !!touched.dateOfBirth)} />
        </FormField>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField label="Email Address" required error={touched.email ? errors.email : undefined} hint="We'll send confirmation to this email">
          <Input type="email" value={requesterInfo.email} onChange={(e) => handleRequesterChange("email", e.target.value)} onBlur={() => handleBlur("email")} className={inputClasses(!!errors.email && !!touched.email)} placeholder="your.email@example.com" />
        </FormField>
        <FormField label="Phone Number" required error={touched.phone ? errors.phone : undefined}>
          <Input type="tel" value={requesterInfo.phone} onChange={(e) => handleRequesterChange("phone", e.target.value)} onBlur={() => handleBlur("phone")} className={inputClasses(!!errors.phone && !!touched.phone)} placeholder="(555) 123-4567" />
        </FormField>
      </div>

      <FormField label="Street Address" required error={touched.streetAddress ? errors.streetAddress : undefined}>
        <Input value={requesterInfo.streetAddress} onChange={(e) => handleRequesterChange("streetAddress", e.target.value)} onBlur={() => handleBlur("streetAddress")} className={inputClasses(!!errors.streetAddress && !!touched.streetAddress)} placeholder="123 Main Street, Apt 4B" />
      </FormField>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="col-span-2 md:col-span-1">
          <FormField label="City" required error={touched.city ? errors.city : undefined}>
            <Input value={requesterInfo.city} onChange={(e) => handleRequesterChange("city", e.target.value)} onBlur={() => handleBlur("city")} className={inputClasses(!!errors.city && !!touched.city)} placeholder="City" />
          </FormField>
        </div>
        <FormField label="State" required error={touched.state ? errors.state : undefined}>
          <Select value={requesterInfo.state} onValueChange={(v) => handleRequesterChange("state", v)}>
            <SelectTrigger className={inputClasses(!!errors.state && !!touched.state)}><SelectValue placeholder="Select" /></SelectTrigger>
            <SelectContent>{US_STATES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
          </Select>
        </FormField>
        <FormField label="ZIP Code" required error={touched.zipCode ? errors.zipCode : undefined}>
          <Input value={requesterInfo.zipCode} onChange={(e) => handleRequesterChange("zipCode", e.target.value)} onBlur={() => handleBlur("zipCode")} className={inputClasses(!!errors.zipCode && !!touched.zipCode)} placeholder="12345" maxLength={10} />
        </FormField>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField label="Relationship to Incident" required error={touched.relationship ? errors.relationship : undefined}>
          <Select value={requesterInfo.relationship} onValueChange={(v) => handleRequesterChange("relationship", v)}>
            <SelectTrigger className={inputClasses(!!errors.relationship && !!touched.relationship)}><SelectValue placeholder="Select relationship" /></SelectTrigger>
            <SelectContent>{RELATIONSHIP_OPTIONS.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent>
          </Select>
        </FormField>
        {requesterInfo.relationship === "other" && (
          <FormField label="Please Specify" required error={touched.relationshipOther ? errors.relationshipOther : undefined}>
            <Input value={requesterInfo.relationshipOther} onChange={(e) => handleRequesterChange("relationshipOther", e.target.value)} onBlur={() => handleBlur("relationshipOther")} className={inputClasses(!!errors.relationshipOther && !!touched.relationshipOther)} placeholder="Describe your relationship" />
          </FormField>
        )}
      </div>
    </div>
  );

  // Step 2: Incident Details
  const Step2IncidentDetails = () => (
    <div className="space-y-6">
      <Alert className="bg-amber-50 border-amber-200">
        <Info className="h-4 w-4 text-amber-600" />
        <AlertDescription className="text-amber-700">
          Provide as much detail as possible about the incident. If you have a report number, it will help us locate your report faster.
        </AlertDescription>
      </Alert>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField label="Report Number" hint="If known (e.g., 2024-123456)">
          <Input value={incidentDetails.reportNumber} onChange={(e) => handleIncidentChange("reportNumber", e.target.value)} placeholder="Enter report number if known" />
        </FormField>
        <FormField label="Incident Date" required error={touched.incidentDate ? errors.incidentDate : undefined}>
          <Input type="date" value={incidentDetails.incidentDate} onChange={(e) => handleIncidentChange("incidentDate", e.target.value)} onBlur={() => handleBlur("incidentDate")} className={inputClasses(!!errors.incidentDate && !!touched.incidentDate)} />
        </FormField>
      </div>

      <h4 className="text-md font-semibold mt-6 mb-3">Incident Location</h4>

      <FormField label="Street Address" hint="Where the incident occurred">
        <Input value={incidentDetails.incidentStreet} onChange={(e) => handleIncidentChange("incidentStreet", e.target.value)} placeholder="Street address or intersection" />
      </FormField>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="col-span-2 md:col-span-1">
          <FormField label="City" required error={touched.incidentCity ? errors.incidentCity : undefined}>
            <Input value={incidentDetails.incidentCity} onChange={(e) => handleIncidentChange("incidentCity", e.target.value)} onBlur={() => handleBlur("incidentCity")} className={inputClasses(!!errors.incidentCity && !!touched.incidentCity)} placeholder="City" />
          </FormField>
        </div>
        <FormField label="State" required error={touched.incidentState ? errors.incidentState : undefined}>
          <Select value={incidentDetails.incidentState} onValueChange={(v) => handleIncidentChange("incidentState", v)}>
            <SelectTrigger className={inputClasses(!!errors.incidentState && !!touched.incidentState)}><SelectValue placeholder="Select" /></SelectTrigger>
            <SelectContent>{US_STATES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
          </Select>
        </FormField>
        <FormField label="ZIP Code">
          <Input value={incidentDetails.incidentZip} onChange={(e) => handleIncidentChange("incidentZip", e.target.value)} placeholder="12345" maxLength={10} />
        </FormField>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
        <FormField label="Case Type" required error={touched.caseType ? errors.caseType : undefined}>
          <Select value={incidentDetails.caseType} onValueChange={(v) => handleIncidentChange("caseType", v)}>
            <SelectTrigger className={inputClasses(!!errors.caseType && !!touched.caseType)}><SelectValue placeholder="Select case type" /></SelectTrigger>
            <SelectContent>{CASE_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
          </Select>
        </FormField>
      </div>

      <FormField label="Additional Details" hint="Any other information that may help locate your report">
        <Textarea value={incidentDetails.caseDescription} onChange={(e) => handleIncidentChange("caseDescription", e.target.value)} placeholder="Describe any additional details about the incident..." rows={4} />
      </FormField>
    </div>
  );

  // Step 3: Delivery Options
  const Step3DeliveryOptions = () => (
    <div className="space-y-6">
      <Alert className="bg-emerald-50 border-emerald-200">
        <Info className="h-4 w-4 text-emerald-600" />
        <AlertDescription className="text-emerald-700">
          Choose how you would like to receive your police report copy. Standard processing takes 5-7 business days.
        </AlertDescription>
      </Alert>

      <div className="space-y-4">
        <h4 className="text-md font-semibold">Delivery Method</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {DELIVERY_METHODS.map((option) => {
            const icons = { pickup: Building, mail: Mail, email: FileDigit };
            const Icon = icons[option.value as keyof typeof icons];
            return (
              <label key={option.value} className={`relative flex flex-col items-center p-4 border-2 rounded-lg cursor-pointer transition-all ${
                deliveryOptions.deliveryMethod === option.value ? "border-primary bg-primary/5" : "border-border hover:border-muted-foreground"
              }`}>
                <input type="radio" name="deliveryMethod" value={option.value} checked={deliveryOptions.deliveryMethod === option.value} onChange={(e) => handleDeliveryChange("deliveryMethod", e.target.value as "pickup" | "mail" | "email")} className="sr-only" />
                <Icon className={`w-6 h-6 mb-2 ${deliveryOptions.deliveryMethod === option.value ? "text-primary" : "text-muted-foreground"}`} />
                <span className="font-semibold">{option.label}</span>
                <span className="text-xs text-muted-foreground text-center mt-1">{option.description}</span>
                {deliveryOptions.deliveryMethod === option.value && (
                  <div className="absolute top-2 right-2 w-5 h-5 bg-primary rounded-full flex items-center justify-center text-primary-foreground">
                    <Check className="w-3 h-3" />
                  </div>
                )}
              </label>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
        <div>
          <h4 className="text-md font-semibold mb-3">Number of Copies</h4>
          <div className="flex items-center gap-4">
            <Button type="button" variant="outline" size="icon" onClick={() => handleDeliveryChange("numberOfCopies", Math.max(1, deliveryOptions.numberOfCopies - 1))}>-</Button>
            <span className="text-2xl font-bold w-12 text-center">{deliveryOptions.numberOfCopies}</span>
            <Button type="button" variant="outline" size="icon" onClick={() => handleDeliveryChange("numberOfCopies", Math.min(10, deliveryOptions.numberOfCopies + 1))}>+</Button>
          </div>
        </div>

        <div>
          <h4 className="text-md font-semibold mb-3">Processing Speed</h4>
          <label className="flex items-start gap-3 p-4 border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
            <Checkbox checked={deliveryOptions.expedited} onCheckedChange={(checked) => handleDeliveryChange("expedited", !!checked)} />
            <div>
              <span className="font-semibold">Expedited Processing</span>
              <p className="text-xs text-muted-foreground mt-1">Receive your report within 2-3 business days</p>
            </div>
          </label>
        </div>
      </div>
    </div>
  );

  // Step 4: Video Request
  const Step4VideoRequest = () => (
    <div className="space-y-6">
      <Alert className="bg-purple-50 border-purple-200">
        <Video className="h-4 w-4 text-purple-600" />
        <AlertDescription className="text-purple-700">
          If you need video evidence such as dashcam footage, body camera recordings, or other video evidence, you can request it here.
        </AlertDescription>
      </Alert>

      <div className="flex items-center gap-3 p-4 border rounded-lg">
        <Checkbox checked={includeVideoRequest} onCheckedChange={(checked) => {
          setIncludeVideoRequest(!!checked);
          if (checked && videoRequests.length === 0) addVideoRequest();
        }} />
        <div>
          <span className="font-semibold">I would like to request video evidence</span>
          <p className="text-xs text-muted-foreground mt-1">Including dashcam footage, body camera recordings, surveillance video, or other video evidence</p>
        </div>
      </div>

      {includeVideoRequest && (
        <div className="space-y-6">
          {videoRequests.map((videoReq, index) => (
            <Card key={index}>
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Video Request #{index + 1}</CardTitle>
                  {videoRequests.length > 1 && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => removeVideoRequest(index)}>
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField label="Video Type" required>
                    <Select value={videoReq.videoType} onValueChange={(v) => updateVideoRequest(index, "videoType", v)}>
                      <SelectTrigger><SelectValue placeholder="Select video type" /></SelectTrigger>
                      <SelectContent>
                        {VIDEO_TYPES.map((t) => (
                          <SelectItem key={t.value} value={t.value}>
                            <div>
                              <div className="font-medium">{t.label}</div>
                              <div className="text-xs text-muted-foreground">{t.description}</div>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormField>
                  {videoReq.videoType === "other" && (
                    <FormField label="Specify Video Type">
                      <Input value={videoReq.videoTypeOther} onChange={(e) => updateVideoRequest(index, "videoTypeOther", e.target.value)} placeholder="Describe the video type" />
                    </FormField>
                  )}
                </div>

                {(videoReq.videoType === "dashcam" || videoReq.videoType === "bodycam") && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FormField label="Vehicle Number" hint="Patrol car number if known">
                      <Input value={videoReq.vehicleNumber} onChange={(e) => updateVideoRequest(index, "vehicleNumber", e.target.value)} placeholder="e.g., Unit 42" />
                    </FormField>
                    <FormField label="Officer Name" hint="If known">
                      <Input value={videoReq.officerName} onChange={(e) => updateVideoRequest(index, "officerName", e.target.value)} placeholder="Officer name" />
                    </FormField>
                    <FormField label="Badge Number" hint="If known">
                      <Input value={videoReq.officerBadgeNumber} onChange={(e) => updateVideoRequest(index, "officerBadgeNumber", e.target.value)} placeholder="Badge #" />
                    </FormField>
                  </div>
                )}

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <FormField label="Start Date">
                    <Input type="date" value={videoReq.videoDateStart} onChange={(e) => updateVideoRequest(index, "videoDateStart", e.target.value)} />
                  </FormField>
                  <FormField label="End Date">
                    <Input type="date" value={videoReq.videoDateEnd} onChange={(e) => updateVideoRequest(index, "videoDateEnd", e.target.value)} />
                  </FormField>
                  <FormField label="Start Time">
                    <Input type="time" value={videoReq.videoTimeStart} onChange={(e) => updateVideoRequest(index, "videoTimeStart", e.target.value)} />
                  </FormField>
                  <FormField label="End Time">
                    <Input type="time" value={videoReq.videoTimeEnd} onChange={(e) => updateVideoRequest(index, "videoTimeEnd", e.target.value)} />
                  </FormField>
                </div>

                <FormField label="Video Description" hint="Describe what you're looking for in the video">
                  <Textarea value={videoReq.videoDescription} onChange={(e) => updateVideoRequest(index, "videoDescription", e.target.value)} placeholder="Describe the specific video footage you need..." rows={3} />
                </FormField>
              </CardContent>
            </Card>
          ))}

          <Button type="button" variant="outline" onClick={addVideoRequest} className="w-full">
            <Plus className="w-4 h-4 mr-2" /> Add Another Video Request
          </Button>
        </div>
      )}
    </div>
  );

  // Step 5: Review & Submit
  const Step5Review = () => {
    const getRelationshipLabel = () => {
      const rel = RELATIONSHIP_OPTIONS.find((r) => r.value === requesterInfo.relationship);
      return requesterInfo.relationship === "other" ? requesterInfo.relationshipOther : rel?.label || "";
    };
    const getCaseTypeLabel = () => CASE_TYPES.find((t) => t.value === incidentDetails.caseType)?.label || "";
    const getDeliveryMethodLabel = () => DELIVERY_METHODS.find((d) => d.value === deliveryOptions.deliveryMethod)?.label || "";

    const SectionCard = ({ title, step, children }: { title: string; step: number; children: React.ReactNode }) => (
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">{title}</CardTitle>
            <Button type="button" variant="ghost" size="sm" onClick={() => goToStep(step)}>Edit</Button>
          </div>
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    );

    const InfoRow = ({ label, value }: { label: string; value: string }) => (
      <div className="flex flex-col sm:flex-row sm:justify-between py-2 border-b last:border-0">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span className="text-sm font-medium">{value || "—"}</span>
      </div>
    );

    return (
      <div className="space-y-6">
        <Alert className="bg-blue-50 border-blue-200">
          <Info className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-700">
            Please review all information below before submitting. Click "Edit" to make changes to any section.
          </AlertDescription>
        </Alert>

        <SectionCard title="Requester Information" step={1}>
          <InfoRow label="Full Name" value={requesterInfo.fullName} />
          <InfoRow label="Date of Birth" value={requesterInfo.dateOfBirth} />
          <InfoRow label="Email" value={requesterInfo.email} />
          <InfoRow label="Phone" value={requesterInfo.phone} />
          <InfoRow label="Address" value={`${requesterInfo.streetAddress}, ${requesterInfo.city}, ${requesterInfo.state} ${requesterInfo.zipCode}`} />
          <InfoRow label="Relationship to Incident" value={getRelationshipLabel()} />
        </SectionCard>

        <SectionCard title="Incident Details" step={2}>
          <InfoRow label="Report Number" value={incidentDetails.reportNumber || "Not provided"} />
          <InfoRow label="Incident Date" value={incidentDetails.incidentDate} />
          <InfoRow label="Incident Location" value={incidentDetails.incidentStreet ? `${incidentDetails.incidentStreet}, ${incidentDetails.incidentCity}, ${incidentDetails.incidentState}` : `${incidentDetails.incidentCity}, ${incidentDetails.incidentState}`} />
          <InfoRow label="Case Type" value={getCaseTypeLabel()} />
          {incidentDetails.caseDescription && <div className="pt-2"><span className="text-sm text-muted-foreground">Additional Details</span><p className="text-sm mt-1">{incidentDetails.caseDescription}</p></div>}
        </SectionCard>

        <SectionCard title="Delivery Options" step={3}>
          <InfoRow label="Delivery Method" value={getDeliveryMethodLabel()} />
          <InfoRow label="Number of Copies" value={deliveryOptions.numberOfCopies.toString()} />
          <InfoRow label="Processing" value={deliveryOptions.expedited ? "Expedited (2-3 days)" : "Standard (5-7 days)"} />
        </SectionCard>

        {includeVideoRequest && videoRequests.length > 0 && (
          <SectionCard title="Video Requests" step={4}>
            {videoRequests.map((vr, i) => (
              <div key={i} className="py-2 border-b last:border-0">
                <Badge variant="secondary" className="mb-2">{VIDEO_TYPES.find(t => t.value === vr.videoType)?.label || vr.videoType}</Badge>
                {vr.videoDescription && <p className="text-sm text-muted-foreground">{vr.videoDescription}</p>}
              </div>
            ))}
          </SectionCard>
        )}

        <div className="bg-muted rounded-lg p-6">
          <label className="flex items-start gap-3 cursor-pointer">
            <Checkbox checked={termsAccepted} onCheckedChange={(checked) => { setTermsAccepted(!!checked); if (errors.terms) setErrors((prev) => { const n = { ...prev }; delete n.terms; return n; }); }} />
            <div>
              <span className="font-medium">I certify that the information provided is true and accurate</span>
              <p className="text-sm text-muted-foreground mt-1">
                I understand that providing false information may result in denial of this request and potential legal consequences.
              </p>
            </div>
          </label>
          {errors.terms && <p className="mt-2 text-sm text-red-600 flex items-center gap-1"><AlertCircle className="w-4 h-4" />{errors.terms}</p>}
        </div>

        {submitMutation.error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{submitMutation.error.message}</AlertDescription>
          </Alert>
        )}
      </div>
    );
  };

  // Confirmation Screen
  const ConfirmationScreen = () => (
    <div className="text-center py-8">
      <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
        <Check className="w-10 h-10 text-emerald-600" />
      </div>
      <h2 className="text-2xl font-bold mb-2">Request Submitted Successfully!</h2>
      <p className="text-muted-foreground mb-6">Your police report request has been received and is being processed.</p>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 max-w-md mx-auto mb-8">
        <p className="text-sm text-blue-700 mb-2">Your Request Number</p>
        <p className="text-2xl font-mono font-bold text-blue-900">{requestNumber}</p>
        <p className="text-xs text-blue-600 mt-2">Please save this number for your records</p>
      </div>

      <div className="bg-muted rounded-lg p-6 max-w-lg mx-auto text-left mb-8">
        <h3 className="font-semibold mb-4">What Happens Next?</h3>
        <ul className="space-y-3">
          <li className="flex items-start gap-3">
            <div className="w-6 h-6 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-xs font-bold text-primary">1</span>
            </div>
            <p className="text-sm text-muted-foreground">A confirmation email has been sent to <strong>{requesterInfo.email}</strong></p>
          </li>
          <li className="flex items-start gap-3">
            <div className="w-6 h-6 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-xs font-bold text-primary">2</span>
            </div>
            <p className="text-sm text-muted-foreground">Our records team will locate and process your report within {deliveryOptions.expedited ? "2-3" : "5-7"} business days</p>
          </li>
          <li className="flex items-start gap-3">
            <div className="w-6 h-6 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-xs font-bold text-primary">3</span>
            </div>
            <p className="text-sm text-muted-foreground">
              {deliveryOptions.deliveryMethod === "pickup" ? "You will receive an email when your report is ready for pickup at the Records Office" :
               deliveryOptions.deliveryMethod === "mail" ? "Your report will be mailed to your address" :
               "Your report will be emailed to you as a PDF attachment"}
            </p>
          </li>
        </ul>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 justify-center no-print">
        <Button type="button" variant="outline" onClick={handlePrint}><Printer className="w-4 h-4 mr-2" />Print Confirmation</Button>
        <Button type="button" onClick={handleStartNew}>Submit Another Request</Button>
      </div>
    </div>
  );

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <Card><CardContent className="p-6 sm:p-8"><ConfirmationScreen /></CardContent></Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Card>
          <CardContent className="p-6 sm:p-8">
            <StepIndicator />
            <form onSubmit={(e) => { e.preventDefault(); if (currentStep === 5) handleSubmit(); else nextStep(); }}>
              {currentStep === 1 && <Step1RequesterInfo />}
              {currentStep === 2 && <Step2IncidentDetails />}
              {currentStep === 3 && <Step3DeliveryOptions />}
              {currentStep === 4 && <Step4VideoRequest />}
              {currentStep === 5 && <Step5Review />}

              <div className="flex flex-col sm:flex-row justify-between gap-4 mt-8 pt-6 border-t">
                {currentStep > 1 ? (
                  <Button type="button" variant="outline" onClick={prevStep}>Previous</Button>
                ) : <div />}
                <Button type="submit" disabled={submitMutation.isPending}>
                  {submitMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  {currentStep === 5 ? (submitMutation.isPending ? "Submitting..." : "Submit Request") : "Continue"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
