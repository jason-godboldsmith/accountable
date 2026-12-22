import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Field } from "./OrgForm";
import type { Stage } from "../../api/types";

const STAGES: { value: Stage; label: string }[] = [
  { value: "new", label: "New" },
  { value: "qualified", label: "Qualified" },
  { value: "proposal", label: "Proposal" },
  { value: "negotiation", label: "Negotiation" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" },
];

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  organization_id: z.string().optional(),
  main_contact_id: z.string().optional(),
  stage: z.enum(["new", "qualified", "proposal", "negotiation", "won", "lost"]),
  value: z.string().min(1, "Value is required"),
  probability: z.string().optional(),
  close_date: z.string().optional(),
});
export type DealFormValues = z.infer<typeof schema>;

function initialValues(
  deal: DealFormProps["deal"] | undefined,
  defaultStage?: Stage
): DealFormValues {
  return {
    name: deal?.name ?? "",
    organization_id: deal?.organization_id ? String(deal.organization_id) : "",
    main_contact_id: deal?.main_contact_id ? String(deal.main_contact_id) : "",
    stage: deal?.stage ?? defaultStage ?? "new",
    value: deal ? String(deal.value) : "",
    probability: deal ? String(deal.probability) : "",
    close_date: deal?.close_date ?? "",
  };
}

export interface DealFormProps {
  contacts?: { id: number; name: string }[];
  organizations: { id: number; name: string }[];
  deal?: {
    id: number;
    name: string;
    organization_id: number | null;
    main_contact_id: number | null;
    stage: Stage;
    value: number;
    probability: number;
    close_date: string | null;
  };
  defaultStage?: Stage;
  onSubmit: (values: DealFormValues) => Promise<void> | void;
  onCancel: () => void;
}

export function DealForm({
  contacts,
  organizations,
  deal,
  defaultStage,
  onSubmit,
  onCancel,
}: DealFormProps) {
  const form = useForm<DealFormValues>({
    resolver: zodResolver(schema),
    defaultValues: initialValues(deal, defaultStage),
  });

  useEffect(() => {
    if (deal) {
      form.reset(initialValues(deal, defaultStage));
    }
  }, [deal, form]);

  const organizationId = form.watch("organization_id");
  const contactOptions = (contacts ?? []).filter(
    (contact) => !organizationId || String(contact.id) === String(organizationId)
  );

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="form">
      <Field label="Name" error={form.formState.errors.name?.message} required>
        <input className="input" {...form.register("name")} />
      </Field>
      <Field label="Organization" error={form.formState.errors.organization_id?.message} required>
        <select className="input" {...form.register("organization_id")}>
          <option value="">Select organization</option>
          {organizations.map((org) => (
            <option key={org.id} value={org.id}>
              {org.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Main contact" error={form.formState.errors.main_contact_id?.message}>
        <select className="input" {...form.register("main_contact_id")}>
          <option value="">No contact</option>
          {contactOptions.map((contact) => (
            <option key={contact.id} value={contact.id}>
              {contact.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Stage" error={form.formState.errors.stage?.message}>
        <select className="input" {...form.register("stage")}>
          {STAGES.map((stage) => (
            <option key={stage.value} value={stage.value}>
              {stage.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Value (£)" error={form.formState.errors.value?.message} required>
        <input className="input" type="number" min={0} step={1} {...form.register("value")} />
      </Field>
      <Field label="Probability (%)" error={form.formState.errors.probability?.message}>
        <input
          className="input"
          type="number"
          min={0}
          max={100}
          {...form.register("probability")}
        />
      </Field>
      <Field label="Close date" error={form.formState.errors.close_date?.message}>
        <input className="input" type="date" {...form.register("close_date")} />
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
