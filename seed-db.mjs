import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const SYNTHETIC_BOOKS = [
  {
    title: "The Great Gatsby",
    author: "F. Scott Fitzgerald",
    genre: "Fiction",
    isbn: "978-0743273565",
    description: "A classic American novel set in the Jazz Age.",
    publicationYear: 1925,
    totalCopies: 3,
    availableCopies: 2,
  },
  {
    title: "To Kill a Mockingbird",
    author: "Harper Lee",
    genre: "Fiction",
    isbn: "978-0061120084",
    description: "A gripping tale of racial injustice and childhood innocence.",
    publicationYear: 1960,
    totalCopies: 4,
    availableCopies: 3,
  },
  {
    title: "1984",
    author: "George Orwell",
    genre: "Dystopian",
    isbn: "978-0451524935",
    description: "A dark vision of totalitarianism and surveillance.",
    publicationYear: 1949,
    totalCopies: 3,
    availableCopies: 1,
  },
  {
    title: "Pride and Prejudice",
    author: "Jane Austen",
    genre: "Romance",
    isbn: "978-0141439518",
    description: "A witty romance exploring love and social class.",
    publicationYear: 1813,
    totalCopies: 3,
    availableCopies: 3,
  },
  {
    title: "The Catcher in the Rye",
    author: "J.D. Salinger",
    genre: "Fiction",
    isbn: "978-0316769174",
    description: "A coming-of-age story following Holden Caulfield.",
    publicationYear: 1951,
    totalCopies: 2,
    availableCopies: 2,
  },
  {
    title: "Brave New World",
    author: "Aldous Huxley",
    genre: "Dystopian",
    isbn: "978-0060085345",
    description: "A futuristic society built on pleasure and conformity.",
    publicationYear: 1932,
    totalCopies: 2,
    availableCopies: 2,
  },
  {
    title: "The Hobbit",
    author: "J.R.R. Tolkien",
    genre: "Fantasy",
    isbn: "978-0547928227",
    description: "An epic adventure of a hobbit's unexpected journey.",
    publicationYear: 1937,
    totalCopies: 3,
    availableCopies: 2,
  },
  {
    title: "Sapiens",
    author: "Yuval Noah Harari",
    genre: "Non-Fiction",
    isbn: "978-0062316097",
    description: "A sweeping history of humankind from the Stone Age to modern times.",
    publicationYear: 2011,
    totalCopies: 2,
    availableCopies: 1,
  },
];

const SYNTHETIC_DOCUMENTS = [
  {
    title: "Borrowing Policy",
    category: "policy",
    content: `Library Borrowing Policy

1. Loan Duration:
   - Books: 21 days
   - Reference materials: 7 days (in-library use only)
   - DVDs/Media: 7 days
   - Audiobooks: 28 days

2. Renewal:
   - Items can be renewed up to 2 times if no holds exist
   - Renewals can be done online, by phone, or in person
   - Renewal extends the due date by the original loan period

3. Fines:
   - Overdue books: $0.25 per day (maximum $10 per item)
   - Lost items: Replacement cost + $5 processing fee
   - Damaged items: Repair cost or replacement cost

4. Holds:
   - Patrons can place up to 10 holds at a time
   - Hold period: 7 days from notification
   - No hold fees for standard holds

5. Lost or Damaged Items:
   - Report immediately to library staff
   - Replacement cost must be paid
   - Original item may be returned within 30 days for refund`,
    source: "Library Administration",
  },
  {
    title: "Membership and Registration",
    category: "policy",
    content: `Membership and Registration Policy

1. Who Can Join:
   - Residents of the service area with valid ID
   - Non-residents can get a temporary card for $25/year
   - Students with valid student ID
   - Children under 18 need parental consent

2. Registration Requirements:
   - Valid government-issued ID
   - Proof of current address (utility bill, lease, etc.)
   - Contact information (phone, email)
   - Signature on membership agreement

3. Card Types:
   - Adult Card: Full borrowing privileges
   - Student Card: Full borrowing privileges
   - Child Card: Limited to age-appropriate materials
   - Senior Card: Same privileges as adult card

4. Card Replacement:
   - Lost or damaged cards: $2 replacement fee
   - Cards expire after 3 years of inactivity
   - Renewal is free with current ID

5. Patron Responsibilities:
   - Maintain current contact information
   - Protect library materials from damage
   - Return items on time
   - Respect other patrons and library policies`,
    source: "Library Administration",
  },
  {
    title: "Frequently Asked Questions",
    category: "faq",
    content: `Frequently Asked Questions

Q: What are the library hours?
A: Monday-Friday: 9 AM - 8 PM, Saturday: 10 AM - 6 PM, Sunday: 12 PM - 5 PM. Closed on major holidays.

Q: How do I get a library card?
A: Visit our registration desk with a valid ID and proof of address. The process takes about 10 minutes.

Q: Can I renew items online?
A: Yes, you can renew items through our website using your library card number and PIN.

Q: What should I do if I lose a book?
A: Report it to the library immediately. You will be charged the replacement cost plus a $5 processing fee.

Q: Can I place a hold on a book?
A: Yes, you can place holds online or by visiting the library. You'll be notified when the item is available.

Q: Is there a late fee?
A: Yes, overdue books incur a fine of $0.25 per day, with a maximum of $10 per item.

Q: Can I borrow items from other library branches?
A: Yes, through our interlibrary loan system. Request items online or ask at the desk.

Q: Are there computer access fees?
A: No, computer access is free for all library cardholders. Sessions are limited to 2 hours per day.

Q: Do you have study rooms available?
A: Yes, study rooms can be reserved online for up to 3 hours per session.

Q: Can I bring my children to the library?
A: Yes, children are welcome. We have a dedicated children's section and offer story time programs.`,
    source: "Library Administration",
  },
  {
    title: "Reference and Research Services",
    category: "policy",
    content: `Reference and Research Services

1. Available Services:
   - In-person reference assistance
   - Phone reference: (555) 123-4567
   - Email reference: reference@library.org
   - Online chat during business hours
   - Research consultations by appointment

2. Research Consultation:
   - Free 30-minute consultation for library cardholders
   - Book appointments through our website
   - Librarians can help with:
     * Database searches
     * Citation formatting
     * Research strategy development
     * Source evaluation

3. Database Access:
   - Academic databases available for free
   - Remote access with library card login
   - Includes: JSTOR, ProQuest, EBSCOhost, and more

4. Interlibrary Loan:
   - Borrow items from other libraries
   - Processing time: 3-7 business days
   - Free for standard requests
   - Expedited service available for $5

5. Document Delivery:
   - Scanned articles can be emailed
   - Available for journal articles and book chapters
   - Free for cardholders`,
    source: "Library Administration",
  },
];

async function seedDatabase() {
  try {
    const connection = await mysql.createConnection(process.env.DATABASE_URL);
    console.log("Connected to database");

    // Seed books
    console.log("Seeding books...");
    for (const book of SYNTHETIC_BOOKS) {
      await connection.execute(
        `INSERT INTO books (title, author, genre, isbn, description, publicationYear, totalCopies, availableCopies) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          book.title,
          book.author,
          book.genre,
          book.isbn,
          book.description,
          book.publicationYear,
          book.totalCopies,
          book.availableCopies,
        ]
      );
    }
    console.log(`✓ Seeded ${SYNTHETIC_BOOKS.length} books`);

    // Seed documents
    console.log("Seeding documents...");
    for (const doc of SYNTHETIC_DOCUMENTS) {
      const result = await connection.execute(
        `INSERT INTO documents (title, category, content, source) VALUES (?, ?, ?, ?)`,
        [doc.title, doc.category, doc.content, doc.source]
      );
      const documentId = result[0].insertId;

      // Create chunks for each document
      const chunkSize = 500;
      const chunks = [];
      for (let i = 0; i < doc.content.length; i += chunkSize) {
        chunks.push(doc.content.substring(i, i + chunkSize));
      }

      for (let i = 0; i < chunks.length; i++) {
        await connection.execute(
          `INSERT INTO documentChunks (documentId, chunkIndex, content) VALUES (?, ?, ?)`,
          [documentId, i, chunks[i]]
        );
      }
    }
    console.log(`✓ Seeded ${SYNTHETIC_DOCUMENTS.length} documents with chunks`);

    await connection.end();
    console.log("✓ Database seeding completed successfully");
    process.exit(0);
  } catch (error) {
    console.error("Error seeding database:", error);
    process.exit(1);
  }
}

seedDatabase();
