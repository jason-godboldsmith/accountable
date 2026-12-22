import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useContact, useContactTimeline, useDeals, useOrganizations } from "../../hooks/queries";
import { useActivityChanged } from "../../hooks/useActivityChanged";
import { Timeline } from "../../components/Timeline";
import { Modal } from "../../components/Modal";
import { ContactForm } from "../../components/forms/ContactForm";
import type { ContactFormValues } from "../../components/forms/ContactForm";
import type { ContactStatus } from "../../api/types";

const STATUS_LABELS: Record<ContactStatus, string> = {
  lead: "Lead",
  qualified: "Qualified",
  customer: "Customer",
};

export default function ContactPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const contactId = id ? Number(id) : undefined;
  const contactQuery = useContact(contactId);
  const timelineQuery = useContactTimeline(contactId);
  const dealsQuery = useDeals();
  const organizationsQuery = useOrganizations();
  const contact = contactQuery.data!;
  const [editOpen, setEditOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useActivityChanged(() => {
    contactQuery.refetch();
    timelineQuery.refetch();
  });

  if (contactQuery.isLoading) return <p className="page-loading">Loading…</p>;
  if (!contact) return <p className="empty">Contact not found.</p>;

  const organization = (organizationsQuery.data ?? []).find(
    (org) => org.id === contact.organization_id
  );
  const mainDeals = (dealsQuery.data ?? []).filter((deal) => deal.main_contact_id === contact.id);

  async function remove() {
    await fetch(`/api/contacts/${contact.id}`, { method: "DELETE" });
    navigate("/contacts");
  }

  async function submit(values: ContactFormValues) {
    await fetch(`/api/contacts/${contact.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: values.name,
        email: values.email || null,
        phone: values.phone || null,
        job_title: values.job_title || null,
        organization_id: values.organization_id ?? null,
        status: values.status,
      }),
    });
    setEditOpen(false);
    contactQuery.refetch();
    dealsQuery.refetch();
  }

  return (
    <div className="record-page contact-page">
      <header className="record-header">
        <div>
          <h1>{contact.name}</h1>
          <div className="record-badges">
            <span className={`pill pill-${contact.status}`}>{STATUS_LABELS[contact.status]}</span>
          </div>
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
        <Fact
          label="Email"
          value={contact.email ? <a href={`mailto:${contact.email}`}>{contact.email}</a> : "—"}
        />
        <Fact label="Phone" value={contact.phone ?? "—"} />
        <Fact label="Job title" value={contact.job_title ?? "—"} />
        <Fact
          label="Organization"
          value={
            organization ? (
              <Link to={`/organizations/${organization.id}`}>{organization.name}</Link>
            ) : (
              "No organization"
            )
          }
        />
      </section>

      <div className="contact-columns">
        <section className="contact-main">
          <div className="timeline-header">
            <h2>Activity and history</h2>
          </div>
          <Timeline
            entries={timelineQuery.data ?? []}
            onChange={() => {
              contactQuery.refetch();
              timelineQuery.refetch();
            }}
          />
          <p className="empty">
            Activities are logged from a deal. To add one, open a deal this contact is the main
            contact on.
          </p>
        </section>

        <aside className="contact-side">
          <h2>Deals you are the main contact on</h2>
          {mainDeals.length === 0 && <p className="empty">No deals.</p>}
          <ul className="mini-list">
            {mainDeals.map((deal) => (
              <li key={deal.id}>
                <Link to={`/deals/${deal.id}`}>{deal.name}</Link>
                <span className="mono">£{new Intl.NumberFormat("en-GB").format(deal.value)}</span>
              </li>
            ))}
          </ul>
        </aside>
      </div>

      <Modal open={editOpen} onOpenChange={setEditOpen} title="Edit contact">
        <ContactForm
          contact={contact}
          organizations={(organizationsQuery.data ?? []).map((org) => ({
            id: org.id,
            name: org.name,
          }))}
          onSubmit={submit}
          onCancel={() => setEditOpen(false)}
        />
      </Modal>

      <Modal
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Delete ${contact.name}?`}
        footer={
          <>
            <button className="btn ghost" onClick={() => setConfirmOpen(false)}>
              Cancel
            </button>
            <button className="btn danger" onClick={remove}>
              Delete contact
            </button>
          </>
        }
      >
        <p>
          Their deals will be kept with no main contact. Their own activities will be deleted. This
          can't be undone.
        </p>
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
