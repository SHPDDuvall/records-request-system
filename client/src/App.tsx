import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import StaffLogin from "./pages/StaffLogin";
import StaffDashboard from "./pages/StaffDashboard";
import StaffRequests from "./pages/StaffRequests";
import RequestDetail from "./pages/RequestDetail";
import StaffAssignments from "./pages/StaffAssignments";
import Reports from "./pages/Reports";

function Router() {
  return (
    <Switch>
      {/* Public Routes */}
      <Route path="/" component={Home} />
      
      {/* Staff Login */}
      <Route path="/staff/login" component={StaffLogin} />
      
      {/* Staff Routes (protected) */}
      <Route path="/staff" component={StaffDashboard} />
      <Route path="/staff/requests" component={StaffRequests} />
      <Route path="/staff/requests/:id" component={RequestDetail} />
      <Route path="/staff/assignments" component={StaffAssignments} />
      <Route path="/staff/reports" component={Reports} />
      
      {/* Fallback */}
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
