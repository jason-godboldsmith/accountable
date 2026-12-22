import { useMemo, useState } from "react";
import { Pencil, Trash2, Plus, Search } from "lucide-react";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import type { ColumnDef } from "@tanstack/react-table";
import { Dialog, DialogContent, DialogTitle } from "@radix-ui/react-dialog";

export interface DeletePreview {
  kept: string[];
  deleted: string[];
  counts: Record<string, number>;
}

export interface TableProps<T> {
  title: string;
  addLabel: string;
  columns: ColumnDef<T, unknown>[];
  data: T[];
  getRowId: (row: T) => string;
  onAdd: () => void;
  onEdit: (row: T) => void;
  onDelete: (row: T) => Promise<void>;
  deletePreview: (row: T) => Promise<DeletePreview>;
  getDeleteLabel: (row: T) => string;
  statusFilter?: {
    value: string;
    onChange: (value: string) => void;
    options: { value: string; label: string; count?: number }[];
  };
  emptyMessage: string;
  getRowLabel?: (row: T) => string;
}

export function DataTable<T extends { name: string }>({
  title,
  addLabel,
  columns,
  data,
  getRowId,
  onAdd,
  onEdit,
  onDelete,
  deletePreview,
  getDeleteLabel,
  statusFilter,
  emptyMessage,
  getRowLabel,
}: TableProps<T>) {
  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<T | null>(null);
  const [preview, setPreview] = useState<DeletePreview | null>(null);
  const [deleting, setDeleting] = useState(false);

  const columnsWithActions = useMemo<ColumnDef<T, unknown>[]>(
    () => [
      ...columns,
      {
        id: "actions",
        header: "",
        cell: ({ row }: { row: { original: T } }) => (
          <span className="row-actions-inner">
            <button
              className="icon-btn"
              aria-label={`Edit ${getRowLabel ? getRowLabel(row.original) : row.original.name}`}
              onClick={() => onEdit(row.original)}
            >
              <Pencil aria-hidden="true" />
            </button>
            <button
              className="icon-btn danger"
              aria-label={`Delete ${getRowLabel ? getRowLabel(row.original) : row.original.name}`}
              onClick={() => askDelete(row.original)}
            >
              <Trash2 aria-hidden="true" />
            </button>
          </span>
        ),
      },
    ],
    [columns, onEdit, getRowLabel, askDelete]
  );

  const table = useReactTable({
    data,
    columns: columnsWithActions,
    getRowId: (row) => getRowId(row),
    globalFilterFn: (row, _columnId, value) => {
      const searchText = String(value ?? "").toLowerCase();
      return JSON.stringify(row.original).toLowerCase().includes(searchText);
    },
    state: { globalFilter: search },
    onGlobalFilterChange: setSearch,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  async function askDelete(row: T) {
    try {
      setPreview(await deletePreview(row));
    } catch {
      setPreview(null);
    }
    setDeleteTarget(row);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await onDelete(deleteTarget);
      setDeleteTarget(null);
      setPreview(null);
    } finally {
      setDeleting(false);
    }
  }

  const filteredCount = table.getFilteredRowModel().rows.length;

  function deleteCopy() {
    if (!preview) return null;
    const parts: string[] = [];
    if (preview.deleted.includes("activities") && preview.deleted.includes("stage_changes")) {
      parts.push("Its activities and stage changes will be deleted.");
    } else if (preview.deleted.includes("activities")) {
      parts.push("Their activities will be deleted.");
    }
    if (preview.kept.includes("contacts"))
      parts.push("Its contacts will be kept, with no organization.");
    if (preview.kept.includes("deals") && preview.kept.includes("contacts"))
      parts.push("Its deals will be kept, with no organization.");
    if (preview.kept.includes("deals") && !preview.kept.includes("contacts"))
      parts.push("Their deals will be kept, with no main contact.");
    parts.push("This can't be undone.");
    return parts.join(" ");
  }

  return (
    <div className="table-page">
      <div className="table-header">
        <div className="table-title">
          <h1>{title}</h1>
          <span className="count mono">
            {search
              ? `${filteredCount} of ${data.length} ${title.toLowerCase()}`
              : `${data.length} ${title.toLowerCase()}`}
          </span>
        </div>
        <div className="table-controls">
          {statusFilter && (
            <div className="segmented" role="group" aria-label="Filter by status">
              {statusFilter.options.map((option) => (
                <button
                  key={option.value}
                  className={statusFilter.value === option.value ? "on" : ""}
                  onClick={() => statusFilter.onChange(option.value)}
                  aria-pressed={statusFilter.value === option.value}
                >
                  {option.label}
                  {option.count !== undefined && <span className="mono"> {option.count}</span>}
                </button>
              ))}
            </div>
          )}
          <label className="search">
            <Search aria-hidden="true" />
            <span className="sr-only">Search</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search"
              aria-label={`Search ${title}`}
            />
          </label>
          <button className="btn" onClick={onAdd}>
            <Plus aria-hidden="true" /> {addLabel}
          </button>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={
                        header.column.getIsSorted() === "asc"
                          ? "ascending"
                          : header.column.getIsSorted() === "desc"
                            ? "descending"
                            : "none"
                      }
                    >
                      {canSort ? (
                        <button className="sort" onClick={header.column.getToggleSortingHandler()}>
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <span className="sort-icon" aria-hidden="true">
                            {header.column.getIsSorted() === "asc"
                              ? "▲"
                              : header.column.getIsSorted() === "desc"
                                ? "▼"
                                : ""}
                          </span>
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.length === 0 && (
              <tr>
                <td className="empty" colSpan={columns.length + 1}>
                  {search ? `No ${title.toLowerCase()} match '${search}'.` : emptyMessage}
                </td>
              </tr>
            )}
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="modal">
          <DialogTitle className="modal-title">
            Delete {deleteTarget ? getDeleteLabel(deleteTarget) : ""}?
          </DialogTitle>
          <div className="modal-body">
            <p>{deleteCopy()}</p>
          </div>
          <div className="modal-footer">
            <button className="btn ghost" onClick={() => setDeleteTarget(null)}>
              Cancel
            </button>
            <button className="btn danger" onClick={confirmDelete} disabled={deleting}>
              {deleting ? "Deleting…" : "Delete"}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
