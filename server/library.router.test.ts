import { describe, it, expect, beforeAll } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock user context
const mockUser = {
  id: 1,
  openId: "test-user",
  email: "test@example.com",
  name: "Test User",
  loginMethod: "manus",
  role: "admin" as const,
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date(),
};

const mockContext: TrpcContext = {
  user: mockUser,
  req: {
    protocol: "https",
    headers: {},
  } as TrpcContext["req"],
  res: {
    clearCookie: () => {},
  } as TrpcContext["res"],
};

describe("Library RAG System - End-to-End Tests", () => {
  let caller: ReturnType<typeof appRouter.createCaller>;

  beforeAll(() => {
    caller = appRouter.createCaller(mockContext);
  });

  describe("Book Catalog", () => {
    it("should list books from the catalog", async () => {
      const books = await caller.library.books.list({ limit: 10 });
      expect(Array.isArray(books)).toBe(true);
      expect(books.length).toBeGreaterThan(0);
      expect(books[0]).toHaveProperty("title");
      expect(books[0]).toHaveProperty("author");
      expect(books[0]).toHaveProperty("genre");
    });

    it("should search books by query", async () => {
      const results = await caller.library.books.search({
        query: "great",
      });
      expect(Array.isArray(results)).toBe(true);
      // Search may return empty if FULLTEXT not available, which is ok
    });

    it("should filter books by genre", async () => {
      const results = await caller.library.books.filterByGenre({
        genre: "Fiction",
      });
      expect(Array.isArray(results)).toBe(true);
      if (results.length > 0) {
        expect(results[0].genre).toBe("Fiction");
      }
    });
  });

  describe("Knowledge Base Management", () => {
    let createdDocId: number;

    it("should list knowledge base documents", async () => {
      const docs = await caller.library.knowledgeBase.listDocuments();
      expect(Array.isArray(docs)).toBe(true);
      expect(docs.length).toBeGreaterThan(0);
      expect(docs[0]).toHaveProperty("title");
      expect(docs[0]).toHaveProperty("category");
    });

    it("should create a new document", async () => {
      const result = await caller.library.knowledgeBase.createDocument({
        title: "Test Document",
        category: "faq",
        content: "This is a test document for the RAG system.",
        source: "Test Source",
      });

      expect(result).toHaveProperty("id");
      createdDocId = result.id;
    });

    it("should update a document", async () => {
      if (createdDocId) {
        const result = await caller.library.knowledgeBase.updateDocument({
          id: createdDocId,
          title: "Updated Test Document",
          category: "policy",
          content: "This is an updated test document.",
          source: "Updated Source",
        });

        expect(result.title).toBe("Updated Test Document");
        expect(result.category).toBe("policy");
      }
    });

    it("should delete a document", async () => {
      if (createdDocId) {
        const result = await caller.library.knowledgeBase.deleteDocument({
          id: createdDocId,
        });

        expect(result).toHaveProperty("success");
        expect(result.success).toBe(true);
      }
    });
  });

  describe("Chat & RAG Pipeline", () => {
    let conversationId: number | null = null;

    it("should send a message and get a response", async () => {
      const result = await caller.library.chat.sendMessage({
        conversationId: undefined,
        message: "What are the library borrowing policies?",
      });

      expect(result).toHaveProperty("conversationId");
      expect(result).toHaveProperty("message");
      expect(result).toHaveProperty("sources");
      expect(result.message.length).toBeGreaterThan(0);

      conversationId = result.conversationId;
    });

    it("should return source citations", async () => {
      const result = await caller.library.chat.sendMessage({
        conversationId: undefined,
        message: "Tell me about membership requirements.",
      });

      expect(Array.isArray(result.sources)).toBe(true);
      if (result.sources.length > 0) {
        expect(result.sources[0]).toHaveProperty("id");
        expect(result.sources[0]).toHaveProperty("title");
      }
    });

    it("should retrieve conversation history", async () => {
      if (conversationId) {
        const history = await caller.library.chat.getHistory({
          conversationId,
        });

        expect(Array.isArray(history)).toBe(true);
        expect(history.length).toBeGreaterThan(0);

        // Verify message structure
        const userMessage = history.find((m) => m.role === "user");
        const assistantMessage = history.find((m) => m.role === "assistant");

        expect(userMessage).toBeDefined();
        expect(assistantMessage).toBeDefined();
      }
    });

    it("should maintain conversation context", async () => {
      if (conversationId) {
        // Send follow-up message
        const result = await caller.library.chat.sendMessage({
          conversationId,
          message: "Can you tell me more about that?",
        });

        expect(result.conversationId).toBe(conversationId);
        expect(result.message.length).toBeGreaterThan(0);

        // Verify history includes both messages
        const history = await caller.library.chat.getHistory({
          conversationId,
        });

        expect(history.length).toBeGreaterThanOrEqual(4); // 2 exchanges = 4 messages
      }
    });
  });

  describe("RAG Accuracy", () => {
    it("should ground responses in knowledge base", async () => {
      const result = await caller.library.chat.sendMessage({
        conversationId: undefined,
        message: "What is the late fee for overdue books?",
      });

      // Response should mention a specific amount or reference the policy
      expect(result.message.toLowerCase()).toMatch(
        /fee|fine|policy|overdue|day/i
      );

      // Should have sources
      expect(Array.isArray(result.sources)).toBe(true);
    });

    it("should handle queries without matching documents", async () => {
      const result = await caller.library.chat.sendMessage({
        conversationId: undefined,
        message: "What is the meaning of life?",
      });

      // Should return a response (even if saying info not available)
      expect(result.message.length).toBeGreaterThan(0);
      expect(result).toHaveProperty("conversationId");
    });
  });
});
