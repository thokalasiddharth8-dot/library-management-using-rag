import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Edit2, Trash2, AlertCircle } from "lucide-react";
import { toast } from "sonner";

type Category = "policy" | "faq" | "guide";

interface DocumentForm {
  title: string;
  category: Category;
  content: string;
  source?: string;
}

export default function KnowledgeBase() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isDeleteConfirming, setIsDeleteConfirming] = useState<number | null>(null);
  const [formData, setFormData] = useState<DocumentForm>({
    title: "",
    category: "policy",
    content: "",
    source: "",
  });

  const listQuery = trpc.library.knowledgeBase.listDocuments.useQuery();
  const createMutation = trpc.library.knowledgeBase.createDocument.useMutation();
  const updateMutation = trpc.library.knowledgeBase.updateDocument.useMutation();
  const deleteMutation = trpc.library.knowledgeBase.deleteDocument.useMutation();

  const handleOpenDialog = (doc?: any) => {
    if (doc) {
      setEditingId(doc.id);
      setFormData({
        title: doc.title,
        category: doc.category,
        content: doc.content,
        source: doc.source,
      });
    } else {
      setEditingId(null);
      setFormData({
        title: "",
        category: "policy",
        content: "",
        source: "",
      });
    }
    setIsDialogOpen(true);
  };

  const handleSaveDocument = async () => {
    if (!formData.title.trim() || !formData.content.trim()) {
      toast.error("Title and content are required");
      return;
    }

    try {
      if (editingId) {
        await updateMutation.mutateAsync({
          id: editingId,
          ...formData,
        });
        toast.success("Document updated successfully");
      } else {
        await createMutation.mutateAsync(formData);
        toast.success("Document created successfully");
      }
      setIsDialogOpen(false);
      listQuery.refetch();
    } catch (error) {
      toast.error("Failed to save document");
      console.error(error);
    }
  };

  const handleDeleteDocument = async (id: number) => {
    try {
      await deleteMutation.mutateAsync({ id });
      toast.success("Document deleted successfully");
      setIsDeleteConfirming(null);
      listQuery.refetch();
    } catch (error) {
      toast.error("Failed to delete document");
      console.error(error);
    }
  };

  const getCategoryColor = (category: Category) => {
    switch (category) {
      case "policy":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
      case "faq":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "guide":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="border-b border-border p-6 bg-card flex items-center justify-between">
        <h1 className="text-3xl font-black text-foreground">Knowledge Base</h1>
        <Button onClick={() => handleOpenDialog()} className="gap-2">
          <Plus className="w-4 h-4" />
          Add Document
        </Button>
      </div>

      {/* Documents List */}
      <div className="flex-1 overflow-y-auto p-6">
        {listQuery.isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Spinner />
          </div>
        ) : (listQuery.data || []).length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <AlertCircle className="w-12 h-12 text-muted-foreground mb-2" />
            <p className="text-muted-foreground">No documents yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {listQuery.data?.map((doc) => (
              <Card key={doc.id} className="p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-bold text-foreground">{doc.title}</h3>
                      <Badge className={getCategoryColor(doc.category as Category)}>
                        {doc.category}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                      {doc.content}
                    </p>
                    {doc.source && (
                      <p className="text-xs text-muted-foreground">
                        Source: {doc.source}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2 ml-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenDialog(doc)}
                    >
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setIsDeleteConfirming(doc.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit Document" : "Add New Document"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground">
                Title
              </label>
              <Input
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                placeholder="Document title"
                className="mt-1"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-foreground">
                Category
              </label>
              <Select
                value={formData.category}
                onValueChange={(value) =>
                  setFormData({ ...formData, category: value as Category })
                }
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="policy">Policy</SelectItem>
                  <SelectItem value="faq">FAQ</SelectItem>
                  <SelectItem value="guide">Guide</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium text-foreground">
                Content
              </label>
              <Textarea
                value={formData.content}
                onChange={(e) =>
                  setFormData({ ...formData, content: e.target.value })
                }
                placeholder="Document content"
                className="mt-1 min-h-64"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-foreground">
                Source (Optional)
              </label>
              <Input
                value={formData.source || ""}
                onChange={(e) =>
                  setFormData({ ...formData, source: e.target.value })
                }
                placeholder="Source reference"
                className="mt-1"
              />
            </div>

            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button onClick={handleSaveDocument} disabled={createMutation.isPending || updateMutation.isPending}>
                {createMutation.isPending || updateMutation.isPending ? (
                  <>
                    <Spinner className="w-4 h-4 mr-2" />
                    Saving...
                  </>
                ) : (
                  "Save"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!isDeleteConfirming} onOpenChange={() => setIsDeleteConfirming(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Document?</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground">
            This action cannot be undone. The document will be permanently deleted.
          </p>
          <div className="flex gap-2 justify-end">
            <Button
              variant="outline"
              onClick={() => setIsDeleteConfirming(null)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (isDeleteConfirming) {
                  handleDeleteDocument(isDeleteConfirming);
                }
              }}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
