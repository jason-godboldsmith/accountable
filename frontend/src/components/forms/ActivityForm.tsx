import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Field } from "./OrgForm";

const schema = z.object({
  type: z.enum(["note", "call", "email"]),
  description: z.string().min(1, "Description is required"),
  occurred_at: z.string().min(1, "When is required"),
  follow_up_date: z.string().optional(),
});
export type ActivityFormValues = z.infer<typeof schema>;

export interface ActivityFormProps {
  initial?: {
    type: "note" | "call" | "email";
    description: string;
    occurred_at: string;
    follow_up_date: string | null;
  };
  onSubmit: (values: ActivityFormValues) => Promise<void> | void;
  onCancel: () => void;
}

function toLocalValue(value: string | null | undefined): string {
  if (!value) {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  }
  return value.slice(0, 16);
}

export function ActivityForm({ initial, onSubmit, onCancel }: ActivityFormProps) {
  const form = useForm<ActivityFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: initial?.type ?? "note",
      description: initial?.description ?? "",
      occurred_at: toLocalValue(initial?.occurred_at),
      follow_up_date: initial?.follow_up_date ?? "",
    },
  });

  useEffect(() => {
    if (initial) {
      form.reset({
        type: initial.type,
        description: initial.description,
        occurred_at: toLocalValue(initial.occurred_at),
        follow_up_date: initial.follow_up_date ?? "",
      });
    }
  }, [initial, form]);

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="form">
      <Field label="Type">
        <div className="segmented" role="group" aria-label="Activity type">
          {(["note", "call", "email"] as const).map((type) => (
            <button
              key={type}
              type="button"
              className={form.watch("type") === type ? "on" : ""}
              onClick={() => form.setValue("type", type)}
              aria-pressed={form.watch("type") === type}
            >
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </button>
          ))}
        </div>
      </Field>
      <Field label="Description" error={form.formState.errors.description?.message} required>
        <textarea className="input" rows={3} {...form.register("description")} />
      </Field>
      <Field label="When" error={form.formState.errors.occurred_at?.message} required>
        <input className="input" type="datetime-local" {...form.register("occurred_at")} />
      </Field>
      <Field label="Follow-up date" error={form.formState.errors.follow_up_date?.message}>
        <input className="input" type="date" {...form.register("follow_up_date")} />
      </Field>
      <div className="form-actions">
        <button type="button" className="btn ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn">
          Save
        </button>
      </div>
    </form>
  );
}
