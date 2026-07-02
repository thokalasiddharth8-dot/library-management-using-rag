import { getDb, getDocumentChunks, getDocumentById } from "./db";
import { documentChunks } from "../drizzle/schema";
import { eq } from "drizzle-orm";

/**
 * Simple cosine similarity function for comparing vectors
 */
function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length) return 0;

  let dotProduct = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    magnitudeA += vecA[i] * vecA[i];
    magnitudeB += vecB[i] * vecB[i];
  }

  magnitudeA = Math.sqrt(magnitudeA);
  magnitudeB = Math.sqrt(magnitudeB);

  if (magnitudeA === 0 || magnitudeB === 0) return 0;
  return dotProduct / (magnitudeA * magnitudeB);
}

/**
 * Simple text-based similarity using word overlap
 * This is a fallback when embeddings are not available
 */
function textSimilarity(text1: string, text2: string): number {
  const words1 = new Set(text1.toLowerCase().split(/\s+/));
  const words2 = new Set(text2.toLowerCase().split(/\s+/));

  let intersection = 0;
  Array.from(words1).forEach((word) => {
    if (words2.has(word)) intersection++;
  });

  const union = words1.size + words2.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export interface RetrievedChunk {
  id: number;
  documentId: number;
  content: string;
  similarity: number;
  documentTitle?: string;
  documentCategory?: string;
}

/**
 * Retrieve relevant document chunks based on query similarity
 */
export async function retrieveRelevantChunks(
  query: string,
  topK: number = 5
): Promise<RetrievedChunk[]> {
  const db = await getDb();
  if (!db) return [];

  try {
    // Get all document chunks
    const allChunks = await db.select().from(documentChunks);

    if (allChunks.length === 0) return [];

    // Get unique document IDs and fetch their details
    const documentIds = Array.from(new Set(allChunks.map((c) => c.documentId)));
    const documentMap = new Map<number, { title: string; category: string }>();

    for (const docId of documentIds) {
      const doc = await getDocumentById(docId);
      if (doc) {
        documentMap.set(docId, { title: doc.title, category: doc.category });
      }
    }

    // Calculate similarity scores
    const scoredChunks = allChunks
      .map((chunk) => {
        const docInfo = documentMap.get(chunk.documentId);
        return {
          id: chunk.id,
          documentId: chunk.documentId,
          content: chunk.content,
          similarity: textSimilarity(query, chunk.content),
          documentTitle: docInfo?.title,
          documentCategory: docInfo?.category,
        };
      })
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, topK);

    // Filter out chunks with very low similarity
    return scoredChunks.filter((chunk) => chunk.similarity > 0.1);
  } catch (error) {
    console.error("Error retrieving relevant chunks:", error);
    return [];
  }
}

/**
 * Format retrieved chunks into a context string for the LLM
 */
export function formatContextForLLM(chunks: RetrievedChunk[]): string {
  if (chunks.length === 0) {
    return "No relevant information found in the knowledge base.";
  }

  const formattedChunks = chunks
    .map(
      (chunk, index) =>
        `[Source ${index + 1} - ${chunk.documentTitle || `Document ${chunk.documentId}`} (${chunk.documentCategory || "document"})]
${chunk.content}`
    )
    .join("\n\n---\n\n");

  return `Based on the following library knowledge base information:\n\n${formattedChunks}`;
}

/**
 * Build a prompt for the LLM to answer a user query using retrieved context
 */
export function buildRAGPrompt(
  query: string,
  context: string,
  sources: Array<{ id: number; title?: string; category?: string }>
): string {
  const sourcesList = sources
    .map((s) => `- ${s.title || `Document ${s.id}`} (${s.category || "document"})`)
    .join("\n");

  return `You are a helpful library assistant. Answer the user's question based ONLY on the provided library knowledge base context. If the information is not available in the context, clearly state that you don't have that information.

Library Knowledge Base Context:
${context}

Sources used:
${sourcesList}

User Question: ${query}

Please provide a helpful and accurate answer based on the context above. Be concise and cite the relevant sources when applicable.`;
}

/**
 * Extract source document information from retrieved chunks
 */
export function extractSourceDocuments(
  chunks: RetrievedChunk[]
): Array<{ id: number; title?: string; category?: string }> {
  const uniqueDocs = new Map<
    number,
    { id: number; title?: string; category?: string }
  >();

  chunks.forEach((chunk) => {
    if (!uniqueDocs.has(chunk.documentId)) {
      uniqueDocs.set(chunk.documentId, {
        id: chunk.documentId,
        title: chunk.documentTitle,
        category: chunk.documentCategory,
      });
    }
  });

  return Array.from(uniqueDocs.values());
}
