import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  website: z.string().optional(),
  industry: z.string().optional(),
  notes: z.string().optional(),
});
export type OrgFormValues = z.infer<typeof schema>;

export interface OrgFormProps {
  organization?: {
    id: number;
    name: string;
    website: string | null;
    industry: string | null;
    notes: string | null;
  };
  onSubmit: (values: OrgFormValues) => Promise<void> | void;
  onCancel: () => void;
}

export function OrgForm({ organization, onSubmit, onCancel }: OrgFormProps) {
  const form = useForm<OrgFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: organization?.name ?? "",
      website: organization?.website ?? "",
      industry: organization?.industry ?? "",
      notes: organization?.notes ?? "",
    },
  });

  useEffect(() => {
    if (organization) {
      form.reset({
        name: organization.name,
        website: organization.website ?? "",
        industry: organization.industry ?? "",
        notes: organization.notes ?? "",
      });
    }
  }, [organization, form]);

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="form">
      <Field label="Name" error={form.formState.errors.name?.message} required>
        <input className="input" {...form.register("name")} />
      </Field>
      <Field label="Website" error={form.formState.errors.website?.message}>
        <input className="input" {...form.register("website")} placeholder="https://" />
      </Field>
      <Field label="Industry" error={form.formState.errors.industry?.message}>
        <input className="input" {...form.register("industry")} />
      </Field>
      <Field label="Notes" error={form.formState.errors.notes?.message}>
        <textarea className="input" rows={3} {...form.register("notes")} />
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

export function Field({
  label,
  error,
  required,
  children,
}: {
  label: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="field">
      <span className="field-label">
        {label} {required && <span aria-hidden="true">*</span>}
      </span>
      {children}
      {error && (
        <span className="field-error" role="alert">
          {error}
        </span>
      )}
    </label>
  );
}
