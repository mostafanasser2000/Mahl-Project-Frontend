import { useState, useRef } from "react";
import { Upload, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

interface BatchImportCustomersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (names: string[]) => void;
  isLoading?: boolean;
}

function parseFirstCsvColumn(line: string): string {
  const trimmed = line.trim();
  if (!trimmed) return "";

  if (trimmed.startsWith('"')) {
    let value = "";
    let i = 1;
    while (i < trimmed.length) {
      if (trimmed[i] === '"') {
        if (trimmed[i + 1] === '"') {
          value += '"';
          i += 2;
          continue;
        }
        break;
      }
      value += trimmed[i];
      i += 1;
    }
    return value.trim();
  }

  const commaIdx = trimmed.indexOf(",");
  return (commaIdx === -1 ? trimmed : trimmed.slice(0, commaIdx)).trim();
}

function parseCustomerNamesText(rawText: string): string[] {
  const cleaned = rawText.replace(/^\uFEFF/, "");
  const lines = cleaned.split(/\r?\n/);
  const names: string[] = [];

  lines.forEach((line, index) => {
    const name = parseFirstCsvColumn(line);
    if (!name) return;
    if (
      index === 0 &&
      (name === "الاسم" || name.toLowerCase() === "name")
    ) {
      return;
    }
    names.push(name);
  });

  return names;
}

export function BatchImportCustomersDialog({
  open,
  onOpenChange,
  onImport,
  isLoading,
}: BatchImportCustomersDialogProps) {
  const [rawText, setRawText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parsedNames = parseCustomerNamesText(rawText);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      setRawText(content);
    };
    reader.readAsText(file, "UTF-8");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedNames.length === 0) return;
    onImport(parsedNames);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && !isLoading) {
      setRawText("");
      setFileName(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle>استيراد قائمة عملاء (CSV)</DialogTitle>
          <DialogDescription>
            اختر ملف CSV يحتوي على أسماء العملاء أو الصق الأسماء مباشرة (اسم في كل
            سطر). سيتم تخطي الأسماء المكررة تلقائياً.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>ملف CSV أو نصي</Label>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt"
                onChange={handleFileChange}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
              >
                <FileSpreadsheet className="ml-2 h-4 w-4" />
                اختيار ملف CSV
              </Button>
              {fileName && (
                <span className="text-sm text-muted-foreground truncate">
                  {fileName}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="batch-customer-names">
              أو الصق أسماء العملاء هنا (اسم في كل سطر)
            </Label>
            <Textarea
              id="batch-customer-names"
              rows={8}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={"الاسم\nأحمد محمد\nمحمود علي"}
              dir="rtl"
            />
            <p className="text-sm text-muted-foreground">
              عدد الأسماء الجاهزة للاستيراد:{" "}
              <span className="font-semibold text-foreground">
                {parsedNames.length}
              </span>
            </p>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isLoading}
            >
              إلغاء
            </Button>
            <Button
              type="submit"
              disabled={isLoading || parsedNames.length === 0}
            >
              <Upload className="ml-2 h-4 w-4" />
              {isLoading ? "جاري الاستيراد..." : `استيراد (${parsedNames.length})`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
