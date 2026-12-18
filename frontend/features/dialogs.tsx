"use client";
import { useForm } from "react-hook-form";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { z } from "zod";
import { send, type Session, type Row } from "./api";
import { labels, type Action } from "./forms";

export const label = (value: string) =>
  labels[value] ??
  value
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .replace(/^./, (c) => c.toUpperCase());
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="dialog"
      onCancel={onClose}
      aria-label={title}
    >
      <button className="close" onClick={onClose} aria-label="Close">
        ×
      </button>
      <h2>{title}</h2>
      {children}
    </dialog>
  );
}
const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(10),
});
export function Login({
  onLogin,
  onClose,
}: {
  onLogin: (s: Session) => void;
  onClose: () => void;
}) {
  const [register, setRegister] = useState(false);
  const [error, setError] = useState("");
  const {
    register: field,
    handleSubmit,
    formState,
  } = useForm<{ email: string; password: string; name: string }>();
  return (
    <Modal title={register ? "Create account" : "Sign in"} onClose={onClose}>
      <form
        onSubmit={handleSubmit(async (values) => {
          setError("");
          const parsed = loginSchema.safeParse(values);
          if (!parsed.success) {
            setError(
              "Enter a valid email and a password of at least 10 characters.",
            );
            return;
          }
          try {
            onLogin(
              (
                await send<Session>(
                  "/auth/" + (register ? "register" : "login"),
                  undefined,
                  register ? values : parsed.data,
                )
              ).data,
            );
          } catch (e) {
            setError((e as Error).message);
          }
        })}
      >
        {register && (
          <label>
            Name
            <input required autoComplete="name" {...field("name")} />
          </label>
        )}
        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            required
            {...field("email")}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete={register ? "new-password" : "current-password"}
            required
            {...field("password")}
          />
        </label>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button className="primary" disabled={formState.isSubmitting}>
          {formState.isSubmitting
            ? "Please wait…"
            : register
              ? "Create account"
              : "Sign in"}
        </button>
      </form>
      <button
        className="plain"
        onClick={() => {
          setRegister(!register);
          setError("");
        }}
      >
        {register ? "Use an existing account" : "Create a renter account"}
      </button>
    </Modal>
  );
}
export function ActionForm({
  action,
  execute,
  onClose,
  options,
  prefill,
}: {
  action: Action;
  execute: (path: string, body: unknown) => Promise<unknown>;
  onClose: () => void;
  options: Record<string, Row[]>;
  prefill?: Row;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  return (
    <Modal title={action.title} onClose={onClose}>
      {action.note && <p className="muted">{action.note}</p>}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setError("");
          setBusy(true);
          const form = new FormData(e.currentTarget);
          const data: Record<string, unknown> = {};
          try {
            for (const field of action.fields) {
              const value = form.get(field.key);
              if (!value) continue;
              if (field.type === "file" && value instanceof File) {
                if (value.size > 1048576)
                  throw new Error("Choose a file smaller than 1 MiB.");
                data.name = value.name;
                data.base64 = await new Promise<string>((resolve, reject) => {
                  const reader = new FileReader();
                  reader.onload = () =>
                    resolve(String(reader.result).split(",")[1]);
                  reader.onerror = reject;
                  reader.readAsDataURL(value);
                });
              } else if (field.type === "number")
                data[field.key] = Number(value);
              else if (field.type === "checkbox") data[field.key] = true;
              else if (field.type === "datetime-local")
                data[field.key] = new Date(String(value)).toISOString();
              else data[field.key] = value;
            }
            await execute(action.path ?? "/actions/" + action.id, data);
            setSaved(true);
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {action.fields.map((field) => {
          const initial = String(prefill?.[field.key] ?? "");
          const opts =
            field.choices?.map((x) => ({ id: x, title: label(x) })) ??
            options[field.source ?? ""]?.map((row) => ({
              id: String(row.id),
              title: String(
                row.title ??
                  row.name ??
                  row.label ??
                  row.description ??
                  row.due_on ??
                  row.id,
              ),
            }));
          return (
            <label key={field.key}>
              {field.title}
              {opts?.length ? (
                <select
                  name={field.key}
                  required={!field.optional}
                  defaultValue={initial}
                >
                  <option value="">Choose…</option>
                  {opts.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.title}
                    </option>
                  ))}
                </select>
              ) : field.type === "textarea" ? (
                <textarea
                  name={field.key}
                  required={!field.optional}
                  defaultValue={initial}
                />
              ) : (
                <input
                  name={field.key}
                  type={field.type ?? "text"}
                  step={field.type === "number" ? "any" : undefined}
                  required={!field.optional}
                  defaultValue={
                    field.type !== "file" && field.type !== "checkbox"
                      ? initial
                      : undefined
                  }
                />
              )}
            </label>
          );
        })}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        {saved ? (
          <>
            <p role="status">Saved successfully.</p>
            <button type="button" className="primary" onClick={onClose}>
              Done
            </button>
          </>
        ) : (
          <button className="primary" disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </button>
        )}
      </form>
    </Modal>
  );
}
