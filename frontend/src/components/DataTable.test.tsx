import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DataTable } from "./DataTable";
import type { ColumnDef } from "@tanstack/react-table";

type Row = { id: number; name: string; value: number; stage: string };

const rows: Row[] = [
  { id: 1, name: "Acme", value: 1000, stage: "new" },
  { id: 2, name: "Beta", value: 2000, stage: "won" },
  { id: 3, name: "Grenade", value: 3000, stage: "proposal" },
];

const columns: ColumnDef<Row, unknown>[] = [
  { accessorKey: "name", header: "Name" },
  { accessorKey: "value", header: "Value" },
  { accessorKey: "stage", header: "Stage" },
];

describe("DataTable", () => {
  it("renders rows and a count", () => {
    render(
      <DataTable
        title="Deals"
        addLabel="New deal"
        columns={columns}
        data={rows}
        getRowId={(row) => String(row.id)}
        onAdd={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        deletePreview={vi.fn()}
        getDeleteLabel={(row) => row.name}
        emptyMessage="No deals."
      />
    );
    expect(screen.getByText("3 deals")).toBeInTheDocument();
    expect(screen.getByText("Acme")).toBeInTheDocument();
    expect(screen.getByText("Grenade")).toBeInTheDocument();
  });

  it("filters as you type", async () => {
    const user = userEvent.setup();
    render(
      <DataTable
        title="Deals"
        addLabel="New deal"
        columns={columns}
        data={rows}
        getRowId={(row) => String(row.id)}
        onAdd={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        deletePreview={vi.fn()}
        getDeleteLabel={(row) => row.name}
        emptyMessage="No deals."
      />
    );
    await user.type(screen.getByLabelText("Search Deals"), "beta");
    expect(screen.getByText("Beta")).toBeInTheDocument();
    expect(screen.queryByText("Acme")).not.toBeInTheDocument();
    expect(screen.getByText("1 of 3 deals")).toBeInTheDocument();
  });

  it("sorts by clicking a heading", async () => {
    const user = userEvent.setup();
    render(
      <DataTable
        title="Deals"
        addLabel="New deal"
        columns={columns}
        data={rows}
        getRowId={(row) => String(row.id)}
        onAdd={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        deletePreview={vi.fn()}
        getDeleteLabel={(row) => row.name}
        emptyMessage="No deals."
      />
    );
    const nameHeader = screen.getAllByText("Name")[0];
    await user.click(nameHeader);
    const firstCell = screen.getAllByRole("row")[1];
    expect(within(firstCell).getByText("Acme")).toBeInTheDocument();
  });

  it("shows an empty message when there are no rows", () => {
    render(
      <DataTable
        title="Deals"
        addLabel="New deal"
        columns={columns}
        data={[]}
        getRowId={(row) => String(row.id)}
        onAdd={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        deletePreview={vi.fn()}
        getDeleteLabel={(row) => row.name}
        emptyMessage="No deals yet."
      />
    );
    expect(screen.getByText("No deals yet.")).toBeInTheDocument();
  });
});
