import { useState } from "react";
import { Link } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText, Search, Phone, Mail, Clock, Shield, ChevronRight, Video, Building } from "lucide-react";
import RequestForm from "./RequestForm";
import StatusLookup from "./StatusLookup";
import { getLoginUrl } from "@/const";

export default function Home() {
  const { user, isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState<string>("form");

  const isStaff = user?.role === "admin" || user?.role === "staff";

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-primary text-primary-foreground">
        <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4 sm:gap-6">
              <img 
                src="/shpd-logo.png" 
                alt="Shaker Heights Police Department" 
                className="w-16 h-20 sm:w-20 sm:h-24 object-contain"
              />
              <div>
                <h1 className="text-xl sm:text-2xl md:text-3xl font-bold">Police Report Request</h1>
                <p className="text-primary-foreground/80 text-sm sm:text-base mt-1">Shaker Heights Police Department - Records Division</p>
              </div>
            </div>
            <div className="hidden sm:flex items-center gap-4">
              {isStaff ? (
                <Link href="/staff">
                  <Button variant="secondary">Staff Dashboard</Button>
                </Link>
              ) : isAuthenticated ? (
                <span className="text-sm text-primary-foreground/80">Welcome, {user?.name}</span>
              ) : (
                <a href={getLoginUrl()}>
                  <Button variant="secondary">Staff Login</Button>
                </a>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Tab Navigation */}
      <div className="bg-card border-b sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="h-auto p-0 bg-transparent border-0 gap-8">
              <TabsTrigger 
                value="form" 
                className="py-4 px-1 rounded-none border-0 border-b-2 border-b-transparent data-[state=active]:border-b-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none font-medium"
              >
                <FileText className="w-4 h-4 mr-2" />
                Submit New Request
              </TabsTrigger>
              <TabsTrigger 
                value="status" 
                className="py-4 px-1 rounded-none border-0 border-b-2 border-b-transparent data-[state=active]:border-b-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none font-medium"
              >
                <Search className="w-4 h-4 mr-2" />
                Check Request Status
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      {/* Mobile Staff Link */}
      {isStaff && (
        <div className="sm:hidden bg-muted border-b px-4 py-2">
          <Link href="/staff">
            <Button variant="outline" size="sm" className="w-full">
              <Building className="w-4 h-4 mr-2" />
              Go to Staff Dashboard
            </Button>
          </Link>
        </div>
      )}

      {/* Main Content */}
      <main>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsContent value="form" className="mt-0">
            <RequestForm />
          </TabsContent>
          <TabsContent value="status" className="mt-0">
            <StatusLookup />
          </TabsContent>
        </Tabs>

        {/* Info Cards */}
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <FileText className="w-5 h-5 text-primary" />
                  Report Types
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <p>Request copies of police reports for:</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>Traffic accidents</li>
                  <li>Theft and burglary</li>
                  <li>Property damage</li>
                  <li>Domestic incidents</li>
                  <li>Other incidents</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Video className="w-5 h-5 text-primary" />
                  Video Evidence
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <p>Request video evidence including:</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>Dashcam footage</li>
                  <li>Body camera recordings</li>
                  <li>Surveillance video</li>
                  <li>Interview recordings</li>
                  <li>Other video evidence</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Clock className="w-5 h-5 text-primary" />
                  Processing Time
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                <p><strong>Standard:</strong> 5-7 business days</p>
                <p><strong>Expedited:</strong> 2-3 business days</p>
                <p className="text-xs mt-4">Processing times may vary based on request complexity and volume.</p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Help Section */}
        <div className="max-w-6xl mx-auto px-4 pb-8">
          <Card>
            <CardHeader>
              <CardTitle>Need Help?</CardTitle>
              <CardDescription>Contact our Records Division for assistance</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Phone className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium">Phone</p>
                    <p className="text-sm text-muted-foreground">(216) 491-1200</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Mail className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium">Email</p>
                    <p className="text-sm text-muted-foreground">records@shakeronline.com</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Clock className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium">Office Hours</p>
                    <p className="text-sm text-muted-foreground">Mon-Fri: 8AM - 5PM</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-foreground text-background/80 mt-auto">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="text-center sm:text-left">
              <p className="font-semibold text-background">Shaker Heights Police Department</p>
              <p className="text-sm">3355 Lee Road, Shaker Heights, OH 44120</p>
            </div>
            <div className="flex gap-6 text-sm">
              <a href="#" className="hover:text-background transition-colors">Privacy Policy</a>
              <a href="#" className="hover:text-background transition-colors">Accessibility</a>
              <a href="#" className="hover:text-background transition-colors">Contact Us</a>
            </div>
          </div>
          <div className="mt-6 pt-6 border-t border-background/20 text-center text-sm">
            <p>&copy; {new Date().getFullYear()} Shaker Heights Police Department. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
