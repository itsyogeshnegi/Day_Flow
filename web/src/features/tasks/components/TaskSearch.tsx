"use client";

import React from "react";
import { SearchInput } from "@/components/ui/search-input";

interface TaskSearchProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
}

export function TaskSearch({
  value,
  onChange,
  placeholder = "Search tasks by title, description or tags...",
  className,
}: TaskSearchProps) {
  return (
    <SearchInput
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onClear={() => onChange("")}
      placeholder={placeholder}
      className={className}
    />
  );
}
