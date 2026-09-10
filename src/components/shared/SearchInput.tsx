import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { AR } from "@/lib/constants";

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  placeholder?: string;
  className?: string;
}

export function SearchInput({
  value,
  onChange,
  onKeyDown,
  placeholder = AR.common.search,
  className,
}: SearchInputProps) {
  return (
    <div className={`relative ${className}`}>
      <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        className="pr-9"
      />
    </div>
  );
}
