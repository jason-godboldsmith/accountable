import { useState } from "react";
import { Pencil } from "lucide-react";
import { api } from "../api/client";
import type { TimelineEntry, Activity } from "../api/types";
import { dateTime } from "../lib/format";
import { Modal } from "./Modal";
import { ActivityForm } from "./forms/ActivityForm";

const STAGE_LABELS: Record<string, string> = {
  new: "New",
  qualified: "Qualified",
  proposal: "Proposal",
  negotiation: "Negotiation",
  won: "Won",
  lost: "Lost",
};

export function Timeline({
  entries,
  onChange,
}: {
  entries: TimelineEntry[];
  onChange?: () => void;
}) {
  if (entries.length === 0) {
    return <p className="empty">No activity yet. Log the first one above.</p>;
  }
  return (
    <ol className="timeline">
      {entries.map((entry) => {
        if (entry.kind === "activity" && entry.activity) {
          const activity = entry.activity;
          return (
            <li key={`activity-${activity.id}`} className="timeline-item">
              <span className={`timeline-icon type-${activity.type}`} aria-hidden="true">
                {activity.type === "call" ? "☎" : activity.type === "email" ? "✉" : "●"}
              </span>
              <div className="timeline-body">
                <p className="timeline-desc">{activity.description}</p>
                <p className="timeline-meta">
                  {dateTime(activity.occurred_at)}
                  {activity.contact_name && <> · with {activity.contact_name}</>}
                </p>
                {activity.follow_up_date && (
                  <p className="timeline-followup">
                    Follow-up: {activity.follow_up_date.slice(0, 10)}
                    {activity.follow_up_done ? " (done)" : ""}
                  </p>
                )}
              </div>
              <ActivityMenu activity={activity} onChange={onChange} />
            </li>
          );
        }
        const change = entry.stage_change;
        if (!change) return null;
        return (
          <li key={`change-${change.id}`} className="timeline-item">
            <span className="timeline-icon move" aria-hidden="true">
              →
            </span>
            <div className="timeline-body">
              <p className="timeline-desc">
                Moved from {STAGE_LABELS[change.from_stage] ?? change.from_stage} to{" "}
                {STAGE_LABELS[change.to_stage] ?? change.to_stage}
                {change.deal_name && <> · {change.deal_name}</>}
              </p>
              <p className="timeline-meta">{dateTime(change.changed_at)}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function ActivityMenu({ activity, onChange }: { activity: Activity; onChange?: () => void }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);

  async function remove() {
    await api.activities.remove(activity.id);
    setEditing(false);
    onChange?.();
  }

  return (
    <>
      <button className="icon-btn" aria-label="Activity options" onClick={() => setOpen((v) => !v)}>
        <Pencil aria-hidden="true" />
      </button>
      {open && (
        <div className="menu" role="menu">
          <button
            role="menuitem"
            onClick={() => {
              setEditing(true);
              setOpen(false);
            }}
          >
            Edit
          </button>
          <button role="menuitem" className="danger" onClick={remove}>
            Delete
          </button>
        </div>
      )}
      {editing && (
        <Modal open={editing} onOpenChange={setEditing} title="Edit activity">
          <ActivityForm
            initial={{
              type: activity.type,
              description: activity.description,
              occurred_at: activity.occurred_at,
              follow_up_date: activity.follow_up_date,
            }}
            onSubmit={async (values) => {
              await api.activities.update(activity.id, {
                type: values.type,
                description: values.description,
                occurred_at: new Date(values.occurred_at).toISOString(),
                follow_up_date: values.follow_up_date || null,
              });
              setEditing(false);
              onChange?.();
            }}
            onCancel={() => setEditing(false)}
          />
        </Modal>
      )}
    </>
  );
}
