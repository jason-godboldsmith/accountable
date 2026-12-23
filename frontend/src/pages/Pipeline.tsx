import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { useDeals, useOrganizations, useContacts } from "../hooks/queries";
import { money } from "../lib/format";
import { Modal } from "../components/Modal";
import { DealForm } from "../components/forms/DealForm";
import type { Deal, Stage } from "../api/types";

const COLUMNS: { stage: Stage; label: string }[] = [
  { stage: "new", label: "New" },
  { stage: "qualified", label: "Qualified" },
  { stage: "proposal", label: "Proposal" },
  { stage: "negotiation", label: "Negotiation" },
  { stage: "won", label: "Won" },
  { stage: "lost", label: "Lost" },
];

const STAGE_BG: Record<Stage, string> = {
  new: "var(--sea)",
  qualified: "var(--marigold)",
  proposal: "var(--coral)",
  negotiation: "var(--cerulean)",
  won: "var(--ink)",
  lost: "var(--mist)",
};

export default function Pipeline() {
  const { data: deals = [], refetch } = useDeals();
  const organizationsQuery = useOrganizations();
  const contactsQuery = useContacts();
  const [search, setSearch] = useState("");
  const [activeId, setActiveId] = useState<number | null>(null);
  const [newStage, setNewStage] = useState<Stage | null>(null);
  const [newOpen, setNewOpen] = useState(false);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return deals;
    return deals.filter(
      (deal) =>
        deal.name.toLowerCase().includes(term) ||
        (deal.organization_name ?? "").toLowerCase().includes(term) ||
        (deal.main_contact_name ?? "").toLowerCase().includes(term)
    );
  }, [deals, search]);

  const openDeals = deals.filter((deal) => deal.stage !== "won" && deal.stage !== "lost");
  const openValue = openDeals.reduce((sum, deal) => sum + deal.value, 0);
  const expected = openDeals.reduce((sum, deal) => sum + deal.expected_revenue, 0);
  const lateCount = openDeals.filter((deal) => deal.is_late).length;
  const totalOpenValue = openDeals.reduce((sum, deal) => sum + deal.value, 0);

  const activeDeal = deals.find((deal) => deal.id === activeId) ?? null;

  function handleEnd(event: DragEndEvent) {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;
    const dealId = Number(active.id);
    const overId = Number(over.id);
    if (Number.isNaN(dealId) || Number.isNaN(overId)) return;
    if (dealId === overId) return;

    // Determine target column and index from the over element's column data.
    const overDeal = deals.find((deal) => deal.id === overId);
    const stage = overDeal?.stage ?? "new";
    const columnDeals = deals
      .filter((deal) => deal.stage === stage)
      .sort((a, b) => a.position - b.position);
    const overIndex = columnDeals.findIndex((deal) => deal.id === overId);
    const insertAt = overId === dealId ? overIndex : overIndex + (overIndex >= 0 ? 1 : 0);
    void move(dealId, stage, Math.max(0, insertAt));
  }

  async function move(dealId: number, stage: Stage, index: number) {
    const previous = deals;
    // Optimistic: update local query cache through refetch after the call.
    const response = await fetch(`/api/deals/${dealId}/move`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage, index }),
    });
    if (!response.ok) {
      refetch();
      return;
    }
    refetch();
    void previous;
  }

  async function createDeal(values: {
    name: string;
    organization_id?: string;
    main_contact_id?: string;
    stage: Stage;
    value: string;
    probability?: string;
    close_date?: string;
  }) {
    const response = await fetch("/api/deals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: values.name,
        organization_id: values.organization_id ? Number(values.organization_id) : null,
        main_contact_id: values.main_contact_id ? Number(values.main_contact_id) : null,
        stage: values.stage,
        value: Number(values.value),
        probability: values.probability ? Number(values.probability) : undefined,
        close_date: values.close_date || null,
      }),
    });
    if (!response.ok) return;
    setNewOpen(false);
    setNewStage(null);
    refetch();
  }

  return (
    <div className="pipeline-page">
      <div className="page-head">
        <h1>
          Pipeline <span className="chip-open">{openDeals.length} open deals</span>
        </h1>
        <div className="head-actions">
          <label className="search">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search deals"
              aria-label="Search deals"
            />
          </label>
          <button
            className="btn"
            onClick={() => {
              setNewStage(null);
              setNewOpen(true);
            }}
          >
            + New deal
          </button>
        </div>
      </div>

      <div className="summary">
        <div className="sum">
          <span className="label">Open pipeline</span>
          <span className="value">{money(openValue)}</span>
          <span className="sub">{openDeals.length} deals</span>
        </div>
        <div className="sum">
          <span className="label">Expected revenue</span>
          <span className="value">{money(expected)}</span>
          <span className="sub">value × probability</span>
        </div>
        <div className="sum">
          <span className="label">Running late</span>
          <span className="value">{lateCount}</span>
          <span className="sub">open past close date</span>
        </div>
        <StageSplit deals={deals} total={totalOpenValue} />
      </div>
      {search && (
        <p className="search-note">
          Showing {filtered.length} of {deals.length} deals. Totals include all of them.
        </p>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={(event) => setActiveId(Number(event.active.id))}
        onDragEnd={handleEnd}
        modifiers={[restrictToVerticalAxis]}
      >
        <div className="board">
          {COLUMNS.map((column) => {
            const columnDeals = filtered
              .filter((deal) => deal.stage === column.stage)
              .sort((a, b) => a.position - b.position);
            const total = columnDeals.reduce((sum, deal) => sum + deal.value, 0);
            const expectedSum = columnDeals.reduce((sum, deal) => sum + deal.expected_revenue, 0);
            const isClosed = column.stage === "won" || column.stage === "lost";
            return (
              <SortableContext
                key={column.stage}
                id={column.stage}
                items={columnDeals.map((deal) => deal.id)}
                strategy={verticalListSortingStrategy}
              >
                <section className={`col ${column.stage}`}>
                  <div className="col-head">
                    <span className={`pill stage-${column.stage}`}>{column.label}</span>
                    <span className="count">{columnDeals.length}</span>
                    <button
                      className="add"
                      aria-label={`New deal in ${column.label}`}
                      onClick={() => {
                        setNewStage(column.stage);
                        setNewOpen(true);
                      }}
                    >
                      +
                    </button>
                    <div className="totals">
                      <span className="mono">{money(total)}</span>
                      {!isClosed && <span className="mono"> · {money(expectedSum)}</span>}
                    </div>
                  </div>
                  {isClosed && (
                    <div className="col-foot">
                      This quarter · <Link to="/deals">See all in Deals</Link>
                    </div>
                  )}
                  <div className="col-cards">
                    {columnDeals.map((deal) => (
                      <PipelineCardItem key={deal.id} deal={deal} />
                    ))}
                    {columnDeals.length === 0 && <p className="col-empty">Drop deals here</p>}
                  </div>
                </section>
              </SortableContext>
            );
          })}
        </div>
        <DragOverlay>
          {activeDeal ? <div className="card overlay">{activeDeal.name}</div> : null}
        </DragOverlay>
      </DndContext>

      <Modal
        open={newOpen}
        onOpenChange={setNewOpen}
        title={
          newStage
            ? `New deal in ${COLUMNS.find((c) => c.stage === newStage)?.label ?? "New"}`
            : "New deal"
        }
      >
        <DealForm
          contacts={(contactsQuery.data ?? []).map((contact) => ({
            id: contact.id,
            name: contact.name,
          }))}
          organizations={(organizationsQuery.data ?? []).map((org) => ({
            id: org.id,
            name: org.name,
          }))}
          defaultStage={newStage ?? undefined}
          onSubmit={createDeal}
          onCancel={() => {
            setNewOpen(false);
            setNewStage(null);
          }}
        />
      </Modal>
    </div>
  );
}

function PipelineCardItem({ deal }: { deal: Deal }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: deal.id,
  });
  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, transition }
    : { transition };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`card${deal.stage === "won" || deal.stage === "lost" ? " woncard" : ""}${isDragging ? " dragging" : ""}`}
    >
      <button
        className="card-drag"
        aria-label={`Reorder ${deal.name}`}
        {...attributes}
        {...listeners}
      >
        ⠿
      </button>
      <Link to={`/deals/${deal.id}`} className="card-link">
        <div className="name">{deal.name}</div>
        <div className="org">{deal.organization_name ?? "No organization"}</div>
        <div className="facts">
          <span className="mono">{money(deal.value)}</span>
          <span className="prob">{deal.probability}%</span>
          <span>Close {deal.close_date ? deal.close_date.slice(5) : "—"}</span>
          {deal.set_by_hand && <span className="hand">✎ Set by hand</span>}
          {deal.is_late && <span className="late">Late · {deal.days_late} days</span>}
        </div>
      </Link>
    </div>
  );
}

function StageSplit({ deals, total }: { deals: Deal[]; total: number }) {
  const openStages: Stage[] = ["new", "qualified", "proposal", "negotiation"];
  return (
    <div className="split-wrap">
      <div className="splitbar">
        {openStages.map((stage) => {
          const value = deals
            .filter((deal) => deal.stage === stage)
            .reduce((sum, deal) => sum + deal.value, 0);
          const share = total > 0 ? (value / total) * 100 : 0;
          return (
            <div
              key={stage}
              style={{ width: `${share}%`, background: STAGE_BG[stage] }}
              title={`${stage} ${Math.round(share)}%`}
            />
          );
        })}
      </div>
      <div className="legend">
        {openStages.map((stage) => {
          const value = deals
            .filter((deal) => deal.stage === stage)
            .reduce((sum, deal) => sum + deal.value, 0);
          const share = total > 0 ? Math.round((value / total) * 100) : 0;
          return (
            <span key={stage}>
              <i style={{ background: STAGE_BG[stage] }} />
              {stage} {share}%
            </span>
          );
        })}
      </div>
    </div>
  );
}
