"use client";

import { useState, useEffect, useMemo } from "react";
import { TaskFilterState, TaskTabFilter } from "../types/task.types";

const initialFilterState: TaskFilterState = {
  search: "",
  status: "all",
  priority: "all",
  category: "all",
  tag: "",
  view: "all",
  sortBy: "createdAt",
  sortOrder: "desc",
  page: 1,
  limit: 20,
};

export function useTaskFilters(initialView: TaskTabFilter = "all") {
  const [filters, setFilters] = useState<TaskFilterState>({
    ...initialFilterState,
    view: initialView,
  });

  const [searchInput, setSearchInput] = useState("");

  // Debounce search input by 300ms
  useEffect(() => {
    const handler = setTimeout(() => {
      setFilters((prev) => ({
        ...prev,
        search: searchInput.trim(),
        page: 1, // reset to page 1 on new search
      }));
    }, 300);

    return () => clearTimeout(handler);
  }, [searchInput]);

  const setView = (view: TaskTabFilter) => {
    setFilters((prev) => ({
      ...prev,
      view,
      page: 1,
    }));
  };

  const setPriority = (priority: string) => {
    setFilters((prev) => ({
      ...prev,
      priority,
      page: 1,
    }));
  };

  const setCategory = (category: string) => {
    setFilters((prev) => ({
      ...prev,
      category,
      page: 1,
    }));
  };

  const setStatus = (status: string) => {
    setFilters((prev) => ({
      ...prev,
      status,
      page: 1,
    }));
  };

  const setSorting = (sortBy: TaskFilterState["sortBy"], sortOrder: TaskFilterState["sortOrder"]) => {
    setFilters((prev) => ({
      ...prev,
      sortBy,
      sortOrder,
    }));
  };

  const setPage = (page: number) => {
    setFilters((prev) => ({
      ...prev,
      page,
    }));
  };

  const resetFilters = () => {
    setSearchInput("");
    setFilters({
      ...initialFilterState,
      view: filters.view,
    });
  };

  const hasActiveFilters = useMemo(() => {
    return (
      searchInput !== "" ||
      filters.priority !== "all" ||
      filters.category !== "all" ||
      filters.status !== "all" ||
      filters.tag !== ""
    );
  }, [searchInput, filters]);

  // Query params to send to backend API
  const queryParams = useMemo(() => {
    const params: Record<string, any> = {
      view: filters.view,
      sortBy: filters.sortBy,
      sortOrder: filters.sortOrder,
      page: filters.page,
      limit: filters.limit,
    };

    if (filters.search) params.search = filters.search;
    if (filters.status !== "all") params.status = filters.status;
    if (filters.priority !== "all") params.priority = filters.priority;
    if (filters.category !== "all") params.category = filters.category;
    if (filters.tag) params.tag = filters.tag;

    return params;
  }, [filters]);

  return {
    filters,
    searchInput,
    setSearchInput,
    setView,
    setPriority,
    setCategory,
    setStatus,
    setSorting,
    setPage,
    resetFilters,
    hasActiveFilters,
    queryParams,
  };
}
