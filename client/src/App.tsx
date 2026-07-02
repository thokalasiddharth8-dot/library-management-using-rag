import { useState } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { useAuth } from "./_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { BookOpen, MessageSquare, Database, LogOut, User } from "lucide-react";

import ChatAssistant from "./pages/ChatAssistant";
import BookCatalog from "./pages/BookCatalog";
import KnowledgeBase from "./pages/KnowledgeBase";
import NotFound from "./pages/NotFound";

type NavigationTab = "chat" | "catalog" | "knowledge";

function DashboardContent() {
  const [activeTab, setActiveTab] = useState<NavigationTab>("chat");
  const { user, loading, logout } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Spinner />
      </div>
    );
  }

  const navigationItems = [
    {
      id: "chat",
      label: "Chat Assistant",
      icon: MessageSquare,
      component: ChatAssistant,
    },
    {
      id: "catalog",
      label: "Book Catalog",
      icon: BookOpen,
      component: BookCatalog,
    },
    {
      id: "knowledge",
      label: "Knowledge Base",
      icon: Database,
      component: KnowledgeBase,
    },
  ];

  const currentNav = navigationItems.find((item) => item.id === activeTab);
  const CurrentComponent = currentNav?.component;

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <div className="w-64 border-r border-border bg-card flex flex-col">
        {/* Logo/Header */}
        <div className="p-6 border-b border-border">
          <div className="flex items-center gap-2 mb-2">
            <BookOpen className="w-6 h-6 text-accent" />
            <h1 className="text-xl font-black text-foreground">
              Library RAG
            </h1>
          </div>
          <p className="text-xs text-muted-foreground">
            AI-Powered Library Assistant
          </p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as NavigationTab)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive
                    ? "bg-accent text-accent-foreground"
                    : "text-foreground hover:bg-muted"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* User Section */}
        <div className="border-t border-border p-4 space-y-2">
          {user && (
            <>
              <div className="px-4 py-2 rounded-lg bg-muted">
                <div className="flex items-center gap-2 mb-1">
                  <User className="w-4 h-4 text-muted-foreground" />
                  <p className="text-xs font-medium text-foreground truncate">
                    {user.name || user.email}
                  </p>
                </div>
                <p className="text-xs text-muted-foreground">
                  {user.role === "admin" ? "Administrator" : "User"}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => logout()}
                className="w-full gap-2"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {CurrentComponent && <CurrentComponent />}
      </div>
    </div>
  );
}

function Router() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Spinner />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-background">
        <div className="text-center max-w-md">
          <BookOpen className="w-16 h-16 text-accent mx-auto mb-4" />
          <h1 className="text-4xl font-black text-foreground mb-2">
            Library RAG Assistant
          </h1>
          <p className="text-muted-foreground mb-6">
            An AI-powered library assistant that helps you find books, understand
            policies, and get answers to FAQs using advanced retrieval-augmented
            generation.
          </p>
          <Button onClick={() => (window.location.href = getLoginUrl())}>
            Sign In to Continue
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Switch>
      <Route path={"/"} component={DashboardContent} />
      <Route path={"/404"} component={NotFound} />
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
