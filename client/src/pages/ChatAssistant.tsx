import { useState, useRef, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { Streamdown } from "streamdown";
import { Send, Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";

interface SourceDocument {
  id: number;
  title?: string;
  category?: string;
}

interface Message {
  id: number;
  role: "user" | "assistant";
  content: string;
  sourceDocumentIds: number[];
  sourceDocuments?: SourceDocument[];
  createdAt: Date;
}

export default function ChatAssistant() {
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const sendMessageMutation = trpc.library.chat.sendMessage.useMutation();
  const getHistoryQuery = trpc.library.chat.getHistory.useQuery(
    { conversationId: conversationId || 0 },
    { enabled: !!conversationId }
  );

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Load conversation history
  useEffect(() => {
    if (getHistoryQuery.data) {
      setMessages(
        getHistoryQuery.data.map((msg) => ({
          ...msg,
          createdAt: new Date(msg.createdAt),
        }))
      );
    }
  }, [getHistoryQuery.data]);

  const handleSendMessage = async () => {
    if (!input.trim()) return;

    setError(null);
    setIsLoading(true);

    try {
      const result = await sendMessageMutation.mutateAsync({
        conversationId: conversationId || undefined,
        message: input,
      });

      if (result.conversationId) {
        setConversationId(result.conversationId);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          role: "user",
          content: input,
          sourceDocumentIds: [],
          createdAt: new Date(),
        },
        {
          id: Date.now() + 1,
          role: "assistant",
          content: result.message,
          sourceDocumentIds: result.sources.map((s) => s.id),
          sourceDocuments: result.sources,
          createdAt: new Date(),
        },
      ]);
      setInput("");
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to send message";
      setError(errorMessage);
      toast.error(errorMessage);
      console.error("Error sending message:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <h2 className="text-2xl font-bold text-foreground mb-2">
              Welcome to Library Assistant
            </h2>
            <p className="text-muted-foreground max-w-md">
              Ask me anything about our library's books, policies, or FAQs. I'll
              provide accurate answers based on our knowledge base.
            </p>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${
                message.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <Card
                className={`max-w-md p-4 ${
                  message.role === "user"
                    ? "bg-accent text-accent-foreground"
                    : "bg-card text-card-foreground"
                }`}
              >
                {message.role === "assistant" ? (
                  <Streamdown>{message.content}</Streamdown>
                ) : (
                  <p>{message.content}</p>
                )}

                {message.role === "assistant" &&
                  message.sourceDocuments &&
                  message.sourceDocuments.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-border text-xs">
                      <p className="font-semibold mb-2">Sources:</p>
                      <ul className="text-muted-foreground space-y-1">
                        {message.sourceDocuments.map((doc) => (
                          <li key={doc.id} className="flex items-start gap-2">
                            <span className="text-accent-blue">•</span>
                            <span>
                              {doc.title || `Document ${doc.id}`}
                              {doc.category && ` (${doc.category})`}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
              </Card>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Error Display */}
      {error && (
        <div className="px-6 py-3 bg-destructive/10 border-t border-destructive/20 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-destructive" />
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      {/* Input Area */}
      <div className="border-t border-border p-6 bg-card">
        <div className="flex gap-2">
          <Input
            placeholder="Ask about books, policies, or FAQs..."
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setError(null);
            }}
            onKeyPress={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            disabled={isLoading}
            className="flex-1"
          />
          <Button
            onClick={handleSendMessage}
            disabled={isLoading || !input.trim()}
            className="gap-2"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
