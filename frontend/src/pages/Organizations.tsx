import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useOrganizations, useContacts, useDeals } from "../hooks/queries";
import { DataTable } from "../components/DataTable";
import { Modal } from "../components/Modal";
import { OrgForm } from "../components/forms/OrgForm";
import type { Organization } from "../api/types";

export default function Organizations() {
  const navigate = useNavigate();
  const orgQuery = useOrganizations();
  const contactsQuery = useContacts();
  const dealsQuery = useDeals();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Organization | null>(null);

  const organizations = orgQuery.data ?? [];
  const contacts = contactsQuery.data ?? [];
  const deals = dealsQuery.data ?? [];

  const contactCounts = contacts.reduce<Record<number, number>>((acc, contact) => {
    if (contact.organization_id) acc[contact.organization_id] = (acc[contact.organization_id] ?? 0) + 1;
    return acc;
  }, {});
  const openByOrg = deals.reduce<Record<number, { count: number; value: number }>>((acc, deal) => {
    if (deal.organization_id && deal.stage !== "won" && deal.stage !== "lost") {
      const entry = acc[deal.organization_id] ?? { count: 0, value: 0 };
      entry.count += 1;
      entry.value += deal.value;
      acc[deal.organization_id] = entry;
    }
    return acc;
  }, {});

  const rows = organizations.map((org) => ({
    ...org,
    contact_count: contactCounts[org.id] ?? 0,
    open_deal_count: openByOrg[org.id]?.count ?? 0,
    open_value: openByOrg[org.id]?.value ?? 0,
  }));

  async function remove(org: Organization) {
    await fetch(`/api/organizations/${org.id}`, { method: "DELETE" });
    orgQuery.refetch();
    contactsQuery.refetch();
    dealsQuery.refetch();
  }

  async function preview(org: Organization) {
    const response = await fetch(`/api/organizations/${org.id}/delete-preview`);
    return response.json();
  }

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(org: Organization) {
    setEditing(org);
    setFormOpen(true);
  }

  async function submit(values: { name: string; website?: string; industry?: string; notes?: string }) {
    const url = editing ? `/api/organizations/${editing.id}` : "/api/organizations";
    const method = editing ? "PATCH" : "POST";
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    if (!response.ok) throw new Error("Could not save the organization.");
    setFormOpen(false);
    setEditing(null);
    orgQuery.refetch();
    contactsQuery.refetch();
    dealsQuery.refetch();
  }

  const columns = [
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }: any) => (
        <Link className="cell-link" to={`/organizations/${row.original.id}`}>{row.original.name}</Link>
      ),
    },
    { accessorKey: "industry", header: "Industry" },
    {
      accessorKey: "website",
      header: "Website",
      cell: ({ row }: any) => row.original.website ?? "—",
    },
    { accessorKey: "contact_count", header: "Contacts", cell: ({ row }: any) => row.original.contact_count },
    { accessorKey: "open_deal_count", header: "Open deals", cell: ({ row }: any) => row.original.open_deal_count },
    {
      accessorKey: "open_value",
      header: "Open value",
      cell: ({ row }: any) => (
        <span className="mono">£{new Intl.NumberFormat("en-GB").format(row.original.open_value)}</span>
      ),
    },
  ] as any;

  return (
    <>
      <DataTable
        title="Organizations"
        addLabel="New organization"
        columns={columns}
        data={rows}
        getRowId={(row) => String(row.id)}
        onAdd={openCreate}
        onEdit={openEdit}
        onDelete={remove}
        deletePreview={preview}
        getDeleteLabel={(org) => org.name}
        emptyMessage="No organizations yet."
        getRowLabel={(org) => org.name}
      />
      <Modal
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editing ? "Edit organization" : "New organization"}
      >
        <OrgForm
          organization={editing ?? undefined}
          onSubmit={submit}
          onCancel={() => { setFormOpen(false); setEditing(null); }}
        />
      </Modal>
    </>
  );
}
