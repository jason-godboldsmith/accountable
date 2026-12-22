import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useDeal, useDealTimeline, useOrganizations, useContacts } from "../../hooks/queries";
import { useActivityChanged } from "../../hooks/useActivityChanged";
import { Timeline } from "../../components/Timeline";
import { LogActivity } from "../../components/LogActivity";
import { Modal } from "../../components/Modal";
import { DealForm } from "../../components/forms/DealForm";
import type { DealFormValues } from "../../components/forms/DealForm";
import { money, dateLong, lateLabel } from "../../lib/format";
import type { Stage } from "../../api/types";

const STAGE_LABELS: Record<Stage, string> = {
  new: "New",
  qualified: "Qualified",
  proposal: "Proposal",
  negotiation: "Negotiation",
  won: "Won",
  lost: "Lost",
};

export default function DealPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dealId = id ? Number(id) : undefined;
  const dealQuery = useDeal(dealId);
  const timelineQuery = useDealTimeline(dealId);
  const organizationsQuery = useOrganizations();
  const contactsQuery = useContacts();
  const deal = dealQuery.data!;
  const [editOpen, setEditOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useActivityChanged(() => {
    dealQuery.refetch();
  });

  if (dealQuery.isLoading) return <p className="page-loading">Loading…</p>;
  if (!deal) return <p className="empty">Deal not found.</p>;
  const dealItem = deal;

  const organization = organizationsQuery.data?.find((org) => org.id === deal.organization_id);
  const contact = contactsQuery.data?.find((c) => c.id === deal.main_contact_id);

  async function remove() {
    await fetch(`/api/deals/${dealItem.id}`, { method: "DELETE" });
    navigate("/deals");
  }

  async function submit(values: DealFormValues) {
    await fetch(`/api/deals/${dealItem.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: values.name,
        organization_id: values.organization_id ?? null,
        main_contact_id: values.main_contact_id ?? null,
        stage: values.stage,
        value: values.value,
        probability: values.probability,
        close_date: values.close_date || null,
      }),
    });
    setEditOpen(false);
    dealQuery.refetch();
  }

  return (
    <div className="record-page">
      <header className="record-header">
        <div>
          <h1>{deal.name}</h1>
          <div className="record-badges">
            <span className={`pill stage-${deal.stage}`}>{STAGE_LABELS[deal.stage]}</span>
            {deal.is_late && <span className="pill alert">{lateLabel(deal.days_late)}</span>}
            {deal.set_by_hand && <span className="pill quiet">Set by hand</span>}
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
        <Fact label="Value" value={money(deal.value)} />
        <Fact label="Probability" value={`${deal.probability}%`} />
        <Fact label="Expected revenue" value={money(deal.expected_revenue)} />
        <Fact label="Close date" value={deal.close_date ? dateLong(deal.close_date) : "—"} />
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
        <Fact
          label="Main contact"
          value={
            contact ? <Link to={`/contacts/${contact.id}`}>{contact.name}</Link> : "No contact"
          }
        />
      </section>

      <section className="record-timeline">
        <div className="timeline-header">
          <h2>Activity and history</h2>
          <LogActivity
            dealId={deal.id}
            contactId={deal.main_contact_id}
            onSaved={() => dealQuery.refetch()}
          />
        </div>
        <Timeline
          entries={timelineQuery.data ?? []}
          onChange={() => {
            dealQuery.refetch();
            timelineQuery.refetch();
          }}
        />
      </section>

      <Modal open={editOpen} onOpenChange={setEditOpen} title="Edit deal">
        <DealForm
          contacts={(contactsQuery.data ?? []).map((c) => ({ id: c.id, name: c.name }))}
          organizations={(organizationsQuery.data ?? []).map((org) => ({
            id: org.id,
            name: org.name,
          }))}
          deal={deal}
          onSubmit={submit}
          onCancel={() => setEditOpen(false)}
        />
      </Modal>

      <Modal
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Delete ${deal.name}?`}
        footer={
          <>
            <button className="btn ghost" onClick={() => setConfirmOpen(false)}>
              Cancel
            </button>
            <button className="btn danger" onClick={remove}>
              Delete deal
            </button>
          </>
        }
      >
        <p>Its activities and stage changes will be deleted. This can't be undone.</p>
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
