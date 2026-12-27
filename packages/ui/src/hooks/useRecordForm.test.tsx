// @vitest-environment happy-dom
import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import type { RecordFormField } from "../components/recordFormModel";
import { renderHook } from "../testing/render";
import { useRecordForm, type UseRecordFormOptions } from "./useRecordForm";

const VendorSchema = z.object({
  name: z.string().min(2, "Use at least 2 characters"),
  limit: z.number().positive("Enter an amount above $0"),
  email: z.email().optional(),
  active: z.boolean(),
});
type Options = UseRecordFormOptions<typeof VendorSchema>;
const fields: RecordFormField<keyof z.input<typeof VendorSchema>>[] = [
  { name: "name", label: "Vendor name", type: "text" },
  { name: "limit", label: "Limit", type: "number" },
  { name: "email", label: "Email", type: "email" },
  { name: "active", label: "Active", type: "switch" },
];

const setup = (overrides: Partial<Options> = {}) => {
  const onSubmit = vi.fn<Options["onSubmit"]>();
  const form = renderHook((props: Options) => useRecordForm(props), {
    schema: VendorSchema,
    fields,
    onSubmit,
    ...overrides,
  });
  return { form, onSubmit };
};

describe("useRecordForm", () => {
  it("submits trimmed text, parsed numbers and blank optionals", async () => {
    const { form, onSubmit } = setup();
    act(() => {
      form.current.setValue("name", "  Tidewater ");
      form.current.setValue("limit", " 1,250.50 ");
      form.current.setValue("email", "   ");
    });
    expect(form.current.isValid).toBe(true);
    await act(() => form.current.handleSubmit());
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
      name: "Tidewater",
      limit: 1250.5,
      active: false,
    });
  });

  it("shows a field's error after blur, and the rest after submit", async () => {
    const onInvalid = vi.fn();
    const { form, onSubmit } = setup({ onInvalid });
    expect(form.current.errors).toEqual({});
    act(() => form.current.setValue("name", "   "));
    act(() => form.current.blurField("name"));
    expect(form.current.errors).toEqual({ name: "Use at least 2 characters" });
    act(() => form.current.setValue("name", "Tidewater"));
    await act(() => form.current.handleSubmit());
    expect(form.current.errors).toEqual({ limit: "Enter limit" });
    expect(onInvalid).toHaveBeenCalledWith("limit");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("tracks changes and resets to the initial values", () => {
    const { form } = setup({ initialValues: { name: "Tidewater", limit: 5 } });
    act(() => form.current.setValue("limit", "6"));
    expect(form.current.isDirty).toBe(true);
    act(() => form.current.setValue("limit", "5"));
    expect(form.current.isDirty).toBe(false);
    act(() => {
      form.current.setValue("name", "");
      form.current.blurField("name");
    });
    act(() => form.current.reset());
    expect(form.current).toMatchObject({
      draft: { name: "Tidewater", limit: "5" },
      errors: {},
      isDirty: false,
    });
  });

  it("submits once at a time and is clean after saving", async () => {
    let finish = () => {};
    const onSubmit = vi.fn(
      () => new Promise<void>((resolve) => (finish = resolve)),
    );
    const { form } = setup({ onSubmit, initialValues: { limit: 5 } });
    act(() => form.current.setValue("name", "Tidewater"));
    let first: Promise<boolean> | undefined;
    await act(async () => {
      first = form.current.handleSubmit();
      expect(await form.current.handleSubmit()).toBe(false);
    });
    expect(form.current.isSubmitting).toBe(true);
    await act(async () => {
      finish();
      expect(await first).toBe(true);
    });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(form.current).toMatchObject({ isSubmitting: false, isDirty: false });
  });

  it("keeps the draft when saving fails, and clears it when asked", async () => {
    const onSubmit = vi
      .fn<Options["onSubmit"]>()
      .mockRejectedValueOnce(new Error("offline"));
    const { form } = setup({
      onSubmit,
      initialValues: { limit: 5 },
      resetOnSubmit: true,
    });
    act(() => form.current.setValue("name", "Tidewater"));
    await act(() => form.current.handleSubmit());
    expect(form.current).toMatchObject({
      submitError: "Your changes were not saved. Try again.",
      draft: { name: "Tidewater" },
      isDirty: true,
    });
    await act(() => form.current.handleSubmit());
    expect(form.current).toMatchObject({
      submitError: null,
      draft: { name: "", limit: "5" },
      errors: {},
    });
  });
});
