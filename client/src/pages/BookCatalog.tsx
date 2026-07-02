import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { Search, BookOpen } from "lucide-react";

const GENRES = [
  "Fiction",
  "Non-Fiction",
  "Fantasy",
  "Romance",
  "Dystopian",
  "Science Fiction",
];

export default function BookCatalog() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);

  const listQuery = trpc.library.books.list.useQuery({ limit: 50 });
  const searchQuery_mutation = trpc.library.books.search.useQuery(
    { query: searchQuery },
    { enabled: searchQuery.length > 0 }
  );
  const genreQuery = trpc.library.books.filterByGenre.useQuery(
    { genre: selectedGenre || "" },
    { enabled: !!selectedGenre }
  );

  let books = listQuery.data || [];

  if (searchQuery.length > 0 && searchQuery_mutation.data) {
    books = searchQuery_mutation.data;
  } else if (selectedGenre && genreQuery.data) {
    books = genreQuery.data;
  }

  const isLoading =
    listQuery.isLoading ||
    searchQuery_mutation.isLoading ||
    genreQuery.isLoading;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="border-b border-border p-6 bg-card">
        <h1 className="text-3xl font-black text-foreground mb-4">
          Book Catalog
        </h1>

        {/* Search Bar */}
        <div className="flex gap-2 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by title, author, or description..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSelectedGenre(null);
              }}
              className="pl-10"
            />
          </div>
        </div>

        {/* Genre Filters */}
        <div className="flex flex-wrap gap-2">
          <Button
            variant={selectedGenre === null ? "default" : "outline"}
            onClick={() => {
              setSelectedGenre(null);
              setSearchQuery("");
            }}
            size="sm"
          >
            All Books
          </Button>
          {GENRES.map((genre) => (
            <Button
              key={genre}
              variant={selectedGenre === genre ? "default" : "outline"}
              onClick={() => {
                setSelectedGenre(genre);
                setSearchQuery("");
              }}
              size="sm"
            >
              {genre}
            </Button>
          ))}
        </div>
      </div>

      {/* Books Grid */}
      <div className="flex-1 overflow-y-auto p-6">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Spinner />
          </div>
        ) : books.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <BookOpen className="w-12 h-12 text-muted-foreground mb-2" />
            <p className="text-muted-foreground">No books found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {books.map((book) => (
              <Card
                key={book.id}
                className="p-4 hover:shadow-lg transition-shadow cursor-pointer"
              >
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-bold text-foreground flex-1 line-clamp-2">
                    {book.title}
                  </h3>
                </div>

                <p className="text-sm text-muted-foreground mb-2">
                  by {book.author}
                </p>

                <p className="text-xs text-muted-foreground mb-3 line-clamp-2">
                  {book.description}
                </p>

                <div className="flex flex-wrap gap-2 mb-3">
                  <Badge variant="secondary" className="text-xs">
                    {book.genre}
                  </Badge>
                  <Badge
                    variant={
                      book.availableCopies > 0 ? "default" : "destructive"
                    }
                    className="text-xs"
                  >
                    {book.availableCopies > 0 ? "Available" : "Borrowed"}
                  </Badge>
                </div>

                <div className="text-xs text-muted-foreground">
                  <p>Published: {book.publicationYear}</p>
                  <p>
                    Copies: {book.availableCopies}/{book.totalCopies}
                  </p>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
