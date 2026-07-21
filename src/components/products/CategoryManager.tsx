import { useState, useMemo, useRef, useEffect } from "react";
import { Plus, Edit, Settings, Tag, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CategoryDialog } from "./CategoryDialog";
import {
  Category,
  useCreateCategory,
  useUpdateCategory,
} from "@/hooks/useProducts";

const PINNED_CATEGORIES = 5;

interface CategoryManagerProps {
  categories: Category[];
}

export function CategoryManager({ categories }: CategoryManagerProps) {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [search, setSearch] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();

  // Focus search when popover opens, clear on close
  useEffect(() => {
    if (popoverOpen) setTimeout(() => searchRef.current?.focus(), 80);
    else setSearch("");
  }, [popoverOpen]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? categories.filter(c => c.name.toLowerCase().includes(q)) : categories;
  }, [categories, search]);

  const pinned = filtered.slice(0, PINNED_CATEGORIES);
  const overflow = filtered.slice(PINNED_CATEGORIES);

  const handleCreate = (name: string) => {
    createCategory.mutate(name, {
      onSuccess: () => setDialogOpen(false),
    });
  };

  const handleUpdate = (name: string) => {
    if (!editingCategory) return;
    updateCategory.mutate(
      { id: editingCategory.id, name },
      {
        onSuccess: () => {
          setEditingCategory(null);
          setDialogOpen(false);
        },
      }
    );
  };

  const openAddDialog = () => {
    setEditingCategory(null);
    setDialogOpen(true);
  };

  const openEditDialog = (category: Category) => {
    setEditingCategory(category);
    setDialogOpen(true);
  };

  return (
    <>
      <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm">
            <Settings className="ml-2 h-4 w-4" />
            إدارة الفئات
          </Button>
        </PopoverTrigger>

        <PopoverContent className="w-72 p-0" align="start">
          {/* Header */}
          <div className="flex items-center justify-between px-3 py-2.5 border-b">
            <h4 className="font-medium text-sm flex items-center gap-1.5">
              <Tag className="h-3.5 w-3.5" />
              الفئات
              <Badge variant="secondary" className="text-xs px-1.5 py-0">
                {categories.length}
              </Badge>
            </h4>
            <Button size="sm" variant="ghost" className="h-7 px-2" onClick={openAddDialog}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {/* Search */}
          <div className="px-3 py-2 border-b">
            <div className="relative">
              <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                ref={searchRef}
                placeholder="ابحث في الفئات..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pr-8 h-7 text-sm"
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          {/* Category list */}
          {categories.length === 0 ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              <Tag className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>لا توجد فئات</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-6 text-center text-sm text-muted-foreground">
              لا توجد فئات مطابقة
            </div>
          ) : (
            <div>
              {/* Pinned first 5 */}
              <div className="px-2 pt-1 pb-0 space-y-0.5">
                {pinned.map((category) => (
                  <div
                    key={category.id}
                    className="flex items-center justify-between px-2 py-1.5 rounded-md hover:bg-accent group"
                  >
                    <Badge variant="outline" className="text-xs">{category.name}</Badge>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => openEditDialog(category)}
                    >
                      <Edit className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>

              {/* Overflow — scrollable, separated */}
              {overflow.length > 0 && (
                <ScrollArea className="max-h-40 border-t mt-1">
                  <div className="px-2 py-1 space-y-0.5">
                    {overflow.map((category) => (
                      <div
                        key={category.id}
                        className="flex items-center justify-between px-2 py-1.5 rounded-md hover:bg-accent group"
                      >
                        <Badge variant="outline" className="text-xs">{category.name}</Badge>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => openEditDialog(category)}
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </div>
          )}

          {/* Footer add button */}
          <div className="p-2 border-t">
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start"
              onClick={openAddDialog}
            >
              <Plus className="ml-2 h-4 w-4" />
              إضافة فئة جديدة
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      <CategoryDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        category={editingCategory}
        onSave={editingCategory ? handleUpdate : handleCreate}
        isLoading={createCategory.isPending || updateCategory.isPending}
      />
    </>
  );
}
