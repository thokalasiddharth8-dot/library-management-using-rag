# Library RAG Assistant - AI-Powered Library Management System

An intelligent library assistant web application that leverages Retrieval-Augmented Generation (RAG) to provide accurate, context-aware answers about books, library policies, and FAQs.

## Overview

The Library RAG Assistant combines a comprehensive knowledge base with advanced AI capabilities to deliver a seamless user experience for library patrons and administrators. The system uses semantic search to retrieve relevant information from a curated library knowledge base, then leverages an LLM to generate grounded, accurate responses.

## Key Features

### 1. AI-Powered Chat Interface
- **Conversational AI**: Ask natural language questions about library books, policies, and FAQs
- **Source Citations**: Every response includes visible citations showing which library documents informed the answer
- **Conversation History**: Persistent chat history with full context preservation
- **Error Handling**: User-friendly error messages and retry capabilities

### 2. Semantic Search & RAG Pipeline
- **Text-Based Similarity Search**: Retrieves the most relevant document chunks based on query similarity
- **Document Chunking**: Long documents are intelligently chunked for precise retrieval
- **Grounded Responses**: LLM responses are strictly grounded in retrieved library knowledge base content
- **Source Tracking**: Full traceability of which documents contributed to each answer

### 3. Book Catalog Browser
- **Search Functionality**: Search books by title, author, or description
- **Genre Filtering**: Filter books by genre (Fiction, Non-Fiction, Fantasy, Romance, Dystopian, Science Fiction)
- **Availability Status**: View real-time availability and copy counts
- **Book Details**: Comprehensive book information including publication year and ISBN

### 4. Knowledge Base Management (Admin Panel)
- **Document Management**: Create, edit, and delete library documents
- **Multiple Categories**: Organize documents as policies, FAQs, or guides
- **Bulk Operations**: Manage multiple documents with metadata tracking
- **Source Attribution**: Track document sources for accountability

### 5. Scandinavian Minimalist Design
- **Clean Aesthetic**: Pale cool gray backgrounds with generous negative space
- **Bold Typography**: Black sans-serif headings with delicate thin subtitles
- **Geometric Accents**: Soft pastel blue and blush pink decorative elements
- **Intuitive Navigation**: Sidebar-based navigation with clear section labels

## Architecture

### Database Schema
- **books**: Library catalog with title, author, genre, ISBN, availability status
- **documents**: Knowledge base documents (policies, FAQs, guides)
- **documentChunks**: Chunked documents for efficient retrieval
- **conversations**: User chat conversations
- **messages**: Individual messages with source citations
- **users**: User accounts with role-based access control

### Backend (tRPC + Express)
- **Chat Procedures**: Send messages, retrieve history, manage conversations
- **Book Procedures**: List, search, and filter books
- **Admin Procedures**: Create, update, delete documents (admin-only)
- **RAG Pipeline**: Semantic search, context formatting, LLM integration

### Frontend (React + Tailwind)
- **Dashboard Layout**: Sidebar navigation with three main sections
- **Chat Assistant**: Real-time messaging with source citations
- **Book Catalog**: Searchable and filterable book browser
- **Knowledge Base**: Admin panel for document management

## Technology Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS 4, shadcn/ui
- **Backend**: Express 4, tRPC 11, Node.js
- **Database**: MySQL/TiDB with Drizzle ORM
- **AI/LLM**: Manus Built-in LLM API
- **Authentication**: Manus OAuth
- **Styling**: Tailwind CSS with custom Scandinavian theme

## Getting Started

### Prerequisites
- Node.js 22+
- pnpm package manager
- MySQL database connection

### Installation
```bash
cd /home/ubuntu/library-rag-system
pnpm install
```

### Database Setup
```bash
# Generate migrations
pnpm drizzle-kit generate

# Apply migrations
pnpm drizzle-kit migrate

# Seed with sample data
node seed-db.mjs
```

### Development
```bash
# Start development server
pnpm dev

# TypeScript checking
pnpm check

# Run tests
pnpm test
```

### Build
```bash
# Build for production
pnpm build

# Start production server
pnpm start
```

## Usage

### For Library Patrons
1. **Chat Assistant**: Ask questions about books, borrowing policies, or library services
2. **Book Catalog**: Browse and search the library's book collection
3. **Conversation History**: Review past questions and answers

### For Administrators
1. **Knowledge Base Management**: Add, edit, or delete library documents
2. **Document Categories**: Organize documents as policies, FAQs, or guides
3. **Source Attribution**: Track and manage document sources

## Synthetic Data

The system comes pre-populated with:
- **8 Books**: Including classics like "The Great Gatsby", "1984", "Pride and Prejudice"
- **4 Documents**: 
  - Borrowing Policy (loan duration, renewals, fines)
  - Membership and Registration Policy
  - Frequently Asked Questions
  - Reference and Research Services

## RAG Pipeline Details

### Retrieval Process
1. User submits a query
2. System calculates text similarity between query and all document chunks
3. Top 5 most similar chunks are retrieved
4. Document metadata (title, category) is attached to each chunk

### Context Formatting
Retrieved chunks are formatted with:
- Source document title
- Document category (policy, FAQ, guide)
- Chunk content
- Similarity scores (internal)

### LLM Integration
- Prompt includes retrieved context and source information
- LLM generates response based solely on provided context
- If information is unavailable, LLM explicitly states this
- Response includes source citations for transparency

## Design Principles

### Scandinavian Minimalism
- **Simplicity**: Minimal visual elements, maximum clarity
- **Functionality**: Every design element serves a purpose
- **Space**: Generous white space for visual breathing room
- **Typography**: Bold, clear headings with delicate supporting text
- **Color**: Cool grays with subtle pastel accents

### User Experience
- **Clarity**: Clear navigation and labeling
- **Feedback**: Immediate response to user actions
- **Error Handling**: Helpful error messages and recovery options
- **Accessibility**: High contrast, keyboard navigation support

## API Endpoints

### Chat Operations
- `POST /api/trpc/library.chat.sendMessage`: Send a message and get AI response
- `GET /api/trpc/library.chat.getHistory`: Retrieve conversation history
- `GET /api/trpc/library.chat.getConversations`: List all user conversations

### Book Operations
- `GET /api/trpc/library.books.list`: List all books with pagination
- `GET /api/trpc/library.books.search`: Search books by query
- `GET /api/trpc/library.books.filterByGenre`: Filter books by genre

### Admin Operations
- `GET /api/trpc/library.knowledgeBase.listDocuments`: List all documents (admin-only)
- `POST /api/trpc/library.knowledgeBase.createDocument`: Create new document (admin-only)
- `PUT /api/trpc/library.knowledgeBase.updateDocument`: Update document (admin-only)
- `DELETE /api/trpc/library.knowledgeBase.deleteDocument`: Delete document (admin-only)

## Performance Considerations

- **Semantic Search**: Efficient text similarity calculations on chunked documents
- **Caching**: Conversation history cached in component state
- **Lazy Loading**: Book catalog uses pagination for large datasets
- **Error Boundaries**: Graceful error handling prevents full app crashes

## Future Enhancements

- Real vector embeddings using embedding models
- Advanced filtering (availability status, publication year range)
- Message streaming for real-time LLM responses
- Conversation export and sharing
- Analytics dashboard for library usage patterns
- Multi-language support
- Mobile app version

## Security & Access Control

- **Authentication**: Manus OAuth for user authentication
- **Authorization**: Role-based access control (admin vs. user)
- **Admin Panel**: Knowledge base management restricted to administrators
- **Data Privacy**: User conversations are private and user-specific

## Troubleshooting

### Chat not responding
- Check LLM API connection
- Verify knowledge base documents are seeded
- Review server logs for errors

### Book catalog empty
- Ensure seed-db.mjs has been run
- Check database connection
- Verify books table is populated

### Source citations missing
- Confirm documents have been created with content
- Check document chunks were generated during creation
- Verify semantic search is retrieving relevant chunks

## Contributing

To add new features or improvements:
1. Update todo.md with new tasks
2. Create feature branch
3. Implement changes with TypeScript
4. Add tests for new functionality
5. Create checkpoint before merging

## License

MIT License - See LICENSE file for details

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review server logs in `.manus-logs/`
3. Consult the API documentation
4. Contact library administration

---

**Version**: 1.0.0  
**Last Updated**: June 18, 2026  
**Status**: Production Ready
