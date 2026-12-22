import { useState } from "react";
import { Link } from "react-router-dom";
import { useDeals, useOrganizations, useContacts } from "../hooks/queries";
import { DataTable } from "../components/DataTable";
import { Modal } from "../components/Modal";
import { DealForm } from "../components/forms/DealForm";
import type { Deal, Stage } from "../api/types";
import type { ColumnDef } from "@tanstack/react-table";

const STAGE_LABELS: Record<Stage, string> = {
  new: "New",
  qualified: "Qualified",
  proposal: "Proposal",
  negotiation: "Negotiation",
  won: "Won",
  lost: "Lost",
};

export default function Deals() {
  const dealsQuery = useDeals();
  const organizationsQuery = useOrganizations();
  const contactsQuery = useContacts();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Deal | null>(null);
  const [defaultStage, setDefaultStage] = useState<Stage | undefined>(undefined);

  const deals = dealsQuery.data ?? [];
  const organizations = organizationsQuery.data ?? [];
  const contacts = contactsQuery.data ?? [];

  const orgName = (id: number | null) => organizations.find((org) => org.id === id)?.name ?? "—";
  const contactName = (id: number | null) =>
    contacts.find((contact) => contact.id === id)?.name ?? "—";

  async function remove(deal: Deal) {
    await fetch(`/api/deals/${deal.id}`, { method: "DELETE" });
    dealsQuery.refetch();
  }

  async function preview(deal: Deal) {
    const response = await fetch(`/api/deals/${deal.id}/delete-preview`);
    return response.json();
  }

  async function submit(values: {
    name: string;
    organization_id?: string;
    main_contact_id?: string;
    stage: Stage;
    value: string;
    probability?: string;
    close_date?: string;
  }) {
    const payload = {
      name: values.name,
      organization_id: values.organization_id ? Number(values.organization_id) : null,
      main_contact_id: values.main_contact_id ? Number(values.main_contact_id) : null,
      stage: values.stage,
      value: Number(values.value),
      probability: values.probability ? Number(values.probability) : undefined,
      close_date: values.close_date || null,
    };
    const url = editing ? `/api/deals/${editing.id}` : "/api/deals";
    const method = editing ? "PATCH" : "POST";
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error("Could not save the deal.");
    setFormOpen(false);
    setEditing(null);
    dealsQuery.refetch();
    organizationsQuery.refetch();
    contactsQuery.refetch();
  }

  const columns: ColumnDef<Deal, unknown>[] = [
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }: { row: { original: Deal } }) => (
        <Link className="cell-link" to={`/deals/${row.original.id}`}>
          {row.original.name}
        </Link>
      ),
    },
    {
      accessorKey: "organization_id",
      header: "Organization",
      cell: ({ row }: { row: { original: Deal } }) => orgName(row.original.organization_id),
    },
    {
      accessorKey: "main_contact_id",
      header: "Main contact",
      cell: ({ row }: { row: { original: Deal } }) => contactName(row.original.main_contact_id),
    },
    {
      accessorKey: "stage",
      header: "Stage",
      cell: ({ row }: { row: { original: Deal } }) => (
        <span className={`pill stage-${row.original.stage}`}>
          {STAGE_LABELS[row.original.stage] ?? row.original.stage}
        </span>
      ),
    },
    {
      accessorKey: "value",
      header: "Value",
      cell: ({ row }: { row: { original: Deal } }) => (
        <span className="mono">£{new Intl.NumberFormat("en-GB").format(row.original.value)}</span>
      ),
    },
    {
      accessorKey: "probability",
      header: "Probability",
      cell: ({ row }: { row: { original: Deal } }) => (
        <span>
          <span className="mono">{row.original.probability}%</span>
          {row.original.set_by_hand && <span className="hand-flag"> Set by hand</span>}
        </span>
      ),
    },
    {
      accessorKey: "expected_revenue",
      header: "Expected revenue",
      cell: ({ row }: { row: { original: Deal } }) => (
        <span className="mono">
          £{new Intl.NumberFormat("en-GB").format(row.original.expected_revenue)}
        </span>
      ),
    },
    {
      accessorKey: "close_date",
      header: "Close date",
      cell: ({ row }: { row: { original: Deal } }) => (
        <span className="mono">
          {row.original.close_date ?? "—"}
          {row.original.is_late && (
            <span className="late-flag"> Late · {row.original.days_late}d</span>
          )}
        </span>
      ),
    },
  ];

  return (
    <>
      <DataTable
        title="Deals"
        addLabel="New deal"
        columns={columns}
        data={deals}
        getRowId={(row) => String(row.id)}
        onAdd={() => {
          setEditing(null);
          setDefaultStage(undefined);
          setFormOpen(true);
        }}
        onEdit={(deal) => {
          setEditing(deal);
          setFormOpen(true);
        }}
        onDelete={remove}
        deletePreview={preview}
        getDeleteLabel={(deal) => deal.name}
        emptyMessage="No deals yet."
        getRowLabel={(deal) => deal.name}
      />
      <Modal open={formOpen} onOpenChange={setFormOpen} title={editing ? "Edit deal" : "New deal"}>
        <DealForm
          contacts={contacts.map((contact) => ({ id: contact.id, name: contact.name }))}
          organizations={organizations.map((org) => ({ id: org.id, name: org.name }))}
          deal={editing ?? undefined}
          defaultStage={defaultStage}
          onSubmit={submit}
          onCancel={() => {
            setFormOpen(false);
            setEditing(null);
          }}
        />
      </Modal>
    </>
  );
}
