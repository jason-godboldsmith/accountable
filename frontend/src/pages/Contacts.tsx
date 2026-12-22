import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useContacts, useOrganizations, useDeals } from "../hooks/queries";
import { DataTable } from "../components/DataTable";
import { Modal } from "../components/Modal";
import { ContactForm } from "../components/forms/ContactForm";
import type { Contact, ContactStatus } from "../api/types";
import type { ColumnDef } from "@tanstack/react-table";

export default function Contacts() {
  const [status, setStatus] = useState<"all" | ContactStatus>("all");
  const contactsQuery = useContacts(status === "all" ? undefined : status);
  const organizationsQuery = useOrganizations();
  const dealsQuery = useDeals();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);

  const contacts = useMemo(() => contactsQuery.data ?? [], [contactsQuery.data]);
  const organizations = organizationsQuery.data ?? [];

  const counts = useMemo(() => {
    const result: Record<string, number> = { all: contacts.length };
    for (const contact of contacts) result[contact.status] = (result[contact.status] ?? 0) + 1;
    return result;
  }, [contacts]);

  const orgName = (id: number | null) => organizations.find((org) => org.id === id)?.name ?? "—";

  async function remove(contact: Contact) {
    await fetch(`/api/contacts/${contact.id}`, { method: "DELETE" });
    contactsQuery.refetch();
    dealsQuery.refetch();
    organizationsQuery.refetch();
  }

  async function preview(contact: Contact) {
    const response = await fetch(`/api/contacts/${contact.id}/delete-preview`);
    return response.json();
  }

  async function submit(values: {
    name: string;
    email?: string;
    phone?: string;
    job_title?: string;
    organization_id?: string;
    status: ContactStatus;
  }) {
    const payload = {
      name: values.name,
      email: values.email || null,
      phone: values.phone || null,
      job_title: values.job_title || null,
      organization_id: values.organization_id ? Number(values.organization_id) : null,
      status: values.status,
    };
    const url = editing ? `/api/contacts/${editing.id}` : "/api/contacts";
    const method = editing ? "PATCH" : "POST";
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error("Could not save the contact.");
    setFormOpen(false);
    setEditing(null);
    contactsQuery.refetch();
    dealsQuery.refetch();
  }

  const columns: ColumnDef<Contact, unknown>[] = [
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }: { row: { original: Contact } }) => (
        <Link className="cell-link" to={`/contacts/${row.original.id}`}>
          {row.original.name}
        </Link>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }: { row: { original: Contact } }) => (
        <span className={`pill pill-${row.original.status}`}>{row.original.status}</span>
      ),
    },
    {
      accessorKey: "organization_id",
      header: "Organization",
      cell: ({ row }: { row: { original: Contact } }) => orgName(row.original.organization_id),
    },
    { accessorKey: "job_title", header: "Job title" },
    { accessorKey: "email", header: "Email" },
    { accessorKey: "phone", header: "Phone" },
  ];

  const filterOptions = [
    { value: "all", label: "All", count: counts.all },
    { value: "lead", label: "Lead", count: counts.lead ?? 0 },
    { value: "qualified", label: "Qualified", count: counts.qualified ?? 0 },
    { value: "customer", label: "Customer", count: counts.customer ?? 0 },
  ];

  return (
    <>
      <DataTable
        title="Contacts"
        addLabel="New contact"
        columns={columns}
        data={contacts}
        getRowId={(row) => String(row.id)}
        onAdd={() => {
          setEditing(null);
          setFormOpen(true);
        }}
        onEdit={(contact) => {
          setEditing(contact);
          setFormOpen(true);
        }}
        onDelete={remove}
        deletePreview={preview}
        getDeleteLabel={(contact) => contact.name}
        statusFilter={{
          value: status,
          onChange: (value) => setStatus(value as "all" | ContactStatus),
          options: filterOptions,
        }}
        emptyMessage="No contacts yet."
        getRowLabel={(contact) => contact.name}
      />
      <Modal
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editing ? "Edit contact" : "New contact"}
      >
        <ContactForm
          contact={editing ?? undefined}
          organizations={organizations.map((org) => ({ id: org.id, name: org.name }))}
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
