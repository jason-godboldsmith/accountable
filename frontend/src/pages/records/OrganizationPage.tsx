import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useOrganization, useOrganizations, useContacts, useDeals } from "../../hooks/queries";
import { Modal } from "../../components/Modal";
import { OrgForm } from "../../components/forms/OrgForm";
import type { OrgFormValues } from "../../components/forms/OrgForm";
import { money } from "../../lib/format";

export default function OrganizationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const orgId = id ? Number(id) : undefined;
  const orgQuery = useOrganization(orgId);
  const contactsQuery = useContacts();
  const dealsQuery = useDeals();
  const allOrgsQuery = useOrganizations();
  const org = orgQuery.data!;
  const [editOpen, setEditOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (orgQuery.isLoading) return <p className="page-loading">Loading…</p>;
  if (!org) return <p className="empty">Organization not found.</p>;

  const contacts = (contactsQuery.data ?? []).filter((c) => c.organization_id === org.id);
  const deals = (dealsQuery.data ?? []).filter((deal) => deal.organization_id === org.id);
  const openDeals = deals.filter((deal) => deal.stage !== "won" && deal.stage !== "lost");
  const openValue = openDeals.reduce((sum, deal) => sum + deal.value, 0);
  const wonValue = deals
    .filter((deal) => deal.stage === "won")
    .reduce((sum, deal) => sum + deal.value, 0);

  async function remove() {
    await fetch(`/api/organizations/${org.id}`, { method: "DELETE" });
    navigate("/organizations");
  }

  async function submit(values: OrgFormValues) {
    await fetch(`/api/organizations/${org.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    setEditOpen(false);
    orgQuery.refetch();
    allOrgsQuery.refetch();
  }

  return (
    <div className="record-page">
      <header className="record-header">
        <div>
          <h1>{org.name}</h1>
          <div className="record-meta">
            {org.industry && <span>{org.industry}</span>}
            {org.website && (
              <a href={org.website} rel="noreferrer">
                {org.website}
              </a>
            )}
          </div>
          {org.notes && <p className="record-notes">{org.notes}</p>}
        </div>
        <div className="record-actions">
          <button className="btn ghost" onClick={() => setEditOpen(true)}>
            Edit
          </button>
          <button className="btn danger" onClick={() => setConfirmOpen(true)}>
            Delete
          </button>
        </div>
      </header>

      <section className="record-facts">
        <Fact label="Open pipeline" value={money(openValue)} />
        <Fact label="Deals won (value)" value={money(wonValue)} />
        <Fact label="Contacts" value={String(contacts.length)} />
        <Fact label="Deals" value={String(deals.length)} />
      </section>

      <section className="record-split">
        <div>
          <h2>Contacts</h2>
          {contacts.length === 0 && <p className="empty">No contacts.</p>}
          <ul className="mini-list">
            {contacts.map((contact) => (
              <li key={contact.id}>
                <Link to={`/contacts/${contact.id}`}>{contact.name}</Link>
                <span className="muted">{contact.job_title ?? ""}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2>Deals</h2>
          {deals.length === 0 && <p className="empty">No deals.</p>}
          <ul className="mini-list">
            {deals.map((deal) => (
              <li key={deal.id}>
                <Link to={`/deals/${deal.id}`}>{deal.name}</Link>
                <span className="mono">£{new Intl.NumberFormat("en-GB").format(deal.value)}</span>
                <span className={`pill stage-${deal.stage}`}>{deal.stage}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Modal open={editOpen} onOpenChange={setEditOpen} title="Edit organization">
        <OrgForm organization={org} onSubmit={submit} onCancel={() => setEditOpen(false)} />
      </Modal>

      <Modal
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Delete ${org.name}?`}
        footer={
          <>
            <button className="btn ghost" onClick={() => setConfirmOpen(false)}>
              Cancel
            </button>
            <button className="btn danger" onClick={remove}>
              Delete organization
            </button>
          </>
        }
      >
        <p>Its contacts and deals will be kept, with no organization. This can't be undone.</p>
      </Modal>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="fact">
      <span className="fact-label">{label}</span>
      <span className="fact-value">{value}</span>
    </div>
  );
}
