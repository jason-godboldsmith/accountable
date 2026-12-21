import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Field } from "./OrgForm";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().optional(),
  phone: z.string().optional(),
  job_title: z.string().optional(),
  organization_id: z.string().optional(),
  status: z.enum(["lead", "qualified", "customer"]),
});

export type ContactFormValues = z.infer<typeof schema>;

export interface ContactFormProps {
  contact?: {
    id: number;
    name: string;
    email: string | null;
    phone: string | null;
    job_title: string | null;
    organization_id: number | null;
    status: "lead" | "qualified" | "customer";
  };
  organizations: { id: number; name: string }[];
  onSubmit: (values: ContactFormValues) => Promise<void> | void;
  onCancel: () => void;
}

export function ContactForm({ contact, organizations, onSubmit, onCancel }: ContactFormProps) {
  const form = useForm<ContactFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: contact?.name ?? "",
      email: contact?.email ?? "",
      phone: contact?.phone ?? "",
      job_title: contact?.job_title ?? "",
      organization_id: contact?.organization_id ? String(contact.organization_id) : "",
      status: contact?.status ?? "lead",
    },
  });

  useEffect(() => {
    if (contact) {
      form.reset({
        name: contact.name,
        email: contact.email ?? "",
        phone: contact.phone ?? "",
        job_title: contact.job_title ?? "",
        organization_id: contact.organization_id ? String(contact.organization_id) : "",
        status: contact.status,
      });
    }
  }, [contact, form]);

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="form">
      <Field label="Name" error={form.formState.errors.name?.message} required>
        <input className="input" {...form.register("name")} />
      </Field>
      <Field label="Email" error={form.formState.errors.email?.message}>
        <input className="input" type="email" {...form.register("email")} />
      </Field>
      <Field label="Phone" error={form.formState.errors.phone?.message}>
        <input className="input" {...form.register("phone")} />
      </Field>
      <Field label="Job title" error={form.formState.errors.job_title?.message}>
        <input className="input" {...form.register("job_title")} />
      </Field>
      <Field label="Organization">
        <select className="input" {...form.register("organization_id")}>
          <option value="">No organization</option>
          {organizations.map((org) => (
            <option key={org.id} value={org.id}>{org.name}</option>
          ))}
        </select>
      </Field>
      <Field label="Status">
        <select className="input" {...form.register("status")}>
          <option value="lead">Lead</option>
          <option value="qualified">Qualified</option>
          <option value="customer">Customer</option>
        </select>
      </Field>
      <div className="form-actions">
        <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn">Save</button>
      </div>
    </form>
  );
}
