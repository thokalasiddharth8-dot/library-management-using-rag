import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { invokeLLM } from "./_core/llm";
import {
  getBooks,
  searchBooks,
  getBooksByGenre,
  getDocuments,
  getDocumentById,
  createDocument,
  updateDocument,
  deleteDocument,
  createConversation,
  getUserConversations,
  getConversationById,
  getConversationMessages,
  createMessage,
  createDocumentChunk,
  getDocumentChunks,
} from "./db";
import {
  retrieveRelevantChunks,
  formatContextForLLM,
  buildRAGPrompt,
  extractSourceDocuments,
  type RetrievedChunk,
} from "./rag";

export const libraryRouter = router({
  // ===== CHAT OPERATIONS =====
  chat: router({
    /**
     * Send a message and get an AI response using RAG
     */
    sendMessage: protectedProcedure
      .input(
        z.object({
          conversationId: z.number().optional(),
          message: z.string().min(1),
        })
      )
      .mutation(async ({ ctx, input }) => {
        try {
          let conversationId = input.conversationId;

          // Create a new conversation if none provided
          if (!conversationId) {
            const result = await createConversation(
              ctx.user.id,
              `Chat - ${new Date().toLocaleString()}`
            );
            conversationId = (result[0] as any).insertId;
          }

          // Save user message
          await createMessage({
            conversationId: conversationId || 0,
            role: "user",
            content: input.message,
          });

          // Retrieve relevant chunks from knowledge base
          const relevantChunks = await retrieveRelevantChunks(input.message, 5);
          const sourceDocs = extractSourceDocuments(relevantChunks);
          const sourceDocumentIds = sourceDocs.map((s) => s.id);

          // Format context for LLM
          const context = formatContextForLLM(relevantChunks);

          // Build RAG prompt
          const ragPrompt = buildRAGPrompt(
            input.message,
            context,
            sourceDocs
          );

          // Get response from LLM
          const response = await invokeLLM({
            messages: [{ role: "user", content: ragPrompt }],
          });

          const rawContent = response.choices[0]?.message?.content;
          const assistantContent =
            typeof rawContent === "string"
              ? rawContent
              : Array.isArray(rawContent)
              ? rawContent
                  .filter((c): c is { type: "text"; text: string } => c.type === "text")
                  .map((c) => c.text)
                  .join(" ")
              : "No response generated";

          // Save assistant message with source citations
          await createMessage({
            conversationId: conversationId || 0,
            role: "assistant",
            content: assistantContent,
            sourceDocumentIds: JSON.stringify(sourceDocumentIds),
          });

          return {
            conversationId: conversationId || 0,
            message: assistantContent,
            sources: sourceDocs,
            relevantChunks,
          };
        } catch (error) {
          console.error("Error in chat.sendMessage:", error);
          throw error;
        }
      }),

    /**
     * Get conversation history
     */
    getHistory: protectedProcedure
      .input(z.object({ conversationId: z.number() }))
      .query(async ({ input }) => {
        try {
          const messages = await getConversationMessages(input.conversationId);
          return messages.map((msg) => ({
            ...msg,
            sourceDocumentIds: msg.sourceDocumentIds
              ? JSON.parse(msg.sourceDocumentIds)
              : [],
          }));
        } catch (error) {
          console.error("Error in chat.getHistory:", error);
          return [];
        }
      }),

    /**
     * Get all conversations for the current user
     */
    getConversations: protectedProcedure.query(async ({ ctx }) => {
      try {
        return await getUserConversations(ctx.user.id);
      } catch (error) {
        console.error("Error in chat.getConversations:", error);
        return [];
      }
    }),
  }),

  // ===== BOOK CATALOG OPERATIONS =====
  books: router({
    /**
     * Get all books with pagination
     */
    list: publicProcedure
      .input(
        z.object({
          limit: z.number().default(20),
          offset: z.number().default(0),
        })
      )
      .query(async ({ input }) => {
        try {
          return await getBooks(input.limit, input.offset);
        } catch (error) {
          console.error("Error in books.list:", error);
          return [];
        }
      }),

    /**
     * Search books by title, author, or description
     */
    search: publicProcedure
      .input(z.object({ query: z.string().min(1) }))
      .query(async ({ input }) => {
        try {
          return await searchBooks(input.query);
        } catch (error) {
          console.error("Error in books.search:", error);
          return [];
        }
      }),

    /**
     * Filter books by genre
     */
    filterByGenre: publicProcedure
      .input(z.object({ genre: z.string() }))
      .query(async ({ input }) => {
        try {
          return await getBooksByGenre(input.genre);
        } catch (error) {
          console.error("Error in books.filterByGenre:", error);
          return [];
        }
      }),
  }),

  // ===== KNOWLEDGE BASE OPERATIONS (ADMIN) =====
  knowledgeBase: router({
    /**
     * Get all documents
     */
    listDocuments: protectedProcedure.query(async ({ ctx }) => {
      try {
        // Only admins can view knowledge base
        if (ctx.user.role !== "admin") {
          throw new Error("Unauthorized: Admin access required");
        }
        return await getDocuments();
      } catch (error) {
        console.error("Error in knowledgeBase.listDocuments:", error);
        return [];
      }
    }),

    /**
     * Create a new document
     */
    createDocument: protectedProcedure
      .input(
        z.object({
          title: z.string().min(1),
          category: z.enum(["policy", "faq", "guide"]),
          content: z.string().min(1),
          source: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        try {
          if (ctx.user.role !== "admin") {
            throw new Error("Unauthorized: Admin access required");
          }

          const result = await createDocument({
            title: input.title,
            category: input.category,
            content: input.content,
            source: input.source,
          });

          const documentId = (result[0] as any).insertId;

          // Create chunks for the document
          const chunkSize = 500;
          const chunks = [];
          for (let i = 0; i < input.content.length; i += chunkSize) {
            chunks.push(input.content.substring(i, i + chunkSize));
          }

          for (let i = 0; i < chunks.length; i++) {
            await createDocumentChunk({
              documentId,
              chunkIndex: i,
              content: chunks[i],
            });
          }

          return { id: documentId, ...input };
        } catch (error) {
          console.error("Error in knowledgeBase.createDocument:", error);
          throw error;
        }
      }),

    /**
     * Update a document
     */
    updateDocument: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          title: z.string().optional(),
          category: z.enum(["policy", "faq", "guide"]).optional(),
          content: z.string().optional(),
          source: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        try {
          if (ctx.user.role !== "admin") {
            throw new Error("Unauthorized: Admin access required");
          }

          const { id, ...updateData } = input;
          await updateDocument(id, updateData);

          // If content is updated, regenerate chunks
          if (input.content) {
            // Create new chunks
            const chunkSize = 500;
            const chunks = [];
            for (let i = 0; i < input.content.length; i += chunkSize) {
              chunks.push(input.content.substring(i, i + chunkSize));
            }

            for (let i = 0; i < chunks.length; i++) {
              await createDocumentChunk({
                documentId: id,
                chunkIndex: i,
                content: chunks[i],
              });
            }
          }

          return { id, ...updateData };
        } catch (error) {
          console.error("Error in knowledgeBase.updateDocument:", error);
          throw error;
        }
      }),

    /**
     * Delete a document
     */
    deleteDocument: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        try {
          if (ctx.user.role !== "admin") {
            throw new Error("Unauthorized: Admin access required");
          }

          await deleteDocument(input.id);
          return { success: true };
        } catch (error) {
          console.error("Error in knowledgeBase.deleteDocument:", error);
          throw error;
        }
      }),

    /**
     * Get document details with chunks
     */
    getDocument: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        try {
          if (ctx.user.role !== "admin") {
            throw new Error("Unauthorized: Admin access required");
          }

          const doc = await getDocumentById(input.id);
          if (!doc) return null;

          const chunks = await getDocumentChunks(input.id);
          return { ...doc, chunks };
        } catch (error) {
          console.error("Error in knowledgeBase.getDocument:", error);
          return null;
        }
      }),
  }),
});

export type LibraryRouter = typeof libraryRouter;
