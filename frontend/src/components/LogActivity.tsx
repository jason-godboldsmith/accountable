import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { api } from "../api/client";
import type { Activity } from "../api/types";
import { Modal } from "./Modal";
import { ActivityForm } from "./forms/ActivityForm";

export function useActivityChanged(refetch: () => void) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const handler = () => setTick((value) => value + 1);
    window.addEventListener("activity-changed", handler);
    return () => window.removeEventListener("activity-changed", handler);
  }, []);
  useEffect(() => {
    if (tick > 0) refetch();
  }, [tick, refetch]);
  return tick;
}

export function LogActivity({ dealId, contactId, onSaved }: {
  dealId: number;
  contactId?: number | null;
  onSaved?: () => void;
}) {
  const [open, setOpen] = useState(false);

  async function submit(values: {
    type: "note" | "call" | "email";
    description: string;
    occurred_at: string;
    follow_up_date?: string;
  }) {
    await api.activities.create({
      type: values.type,
      description: values.description,
      deal_id: dealId,
      contact_id: contactId ?? undefined,
      occurred_at: new Date(values.occurred_at).toISOString(),
      follow_up_date: values.follow_up_date || null,
    });
    setOpen(false);
    onSaved?.();
  }

  return (
    <>
      <button className="btn" onClick={() => setOpen(true)}>
        <Plus aria-hidden="true" /> Log activity
      </button>
      <Modal open={open} onOpenChange={setOpen} title="Log activity">
        <ActivityForm onSubmit={submit} onCancel={() => setOpen(false)} />
      </Modal>
    </>
  );
}
