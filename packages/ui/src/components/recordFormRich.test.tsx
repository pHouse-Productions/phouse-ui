// @vitest-environment happy-dom
import { act, createRef } from "react";
import type { ScrollViewInstance } from "react-native";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import {
  Button,
  RadioGroup,
  RecordForm,
  Text,
  UIProvider,
  useRecordForm,
  type RecordFormField,
} from "../index";
import { coerceDraft, createDraft, validateDraft } from "./recordFormModel";
import { getTestId } from "../testing/queries";
import { press, render, renderHook } from "../testing/render";

const ScopeSchema = z.object({
  title: z.string().min(2, "Enter a title"),
  tags: z.array(z.string()).min(1, "Pick at least one tag"),
  priority: z.enum(["low", "high"]),
});

type ScopeInput = z.input<typeof ScopeSchema>;

const scopeFields: RecordFormField<keyof ScopeInput>[] = [
  { name: "title", label: "Title", type: "text" },
  {
    name: "priority",
    label: "Priority",
    kind: "custom",
    defaultValue: "low",
    renderField: ({ value, onChange, disabled }) => (
      <RadioGroup
        aria-label="Priority"
        options={[
          { value: "low", label: "Low" },
          { value: "high", label: "High" },
        ]}
        value={typeof value === "string" ? value : "low"}
        onValueChange={onChange}
        disabled={disabled}
      />
    ),
  },
  {
    name: "tags",
    label: "Tags",
    kind: "custom",
    fullWidth: true,
    defaultValue: [],
  },
];

describe("RecordForm generalized draft and custom fields", () => {
  it("preserves non-primitive values in createDraft, coerceDraft, and validateDraft", () => {
    const empty = createDraft<ScopeInput>(scopeFields);
    expect(empty).toEqual({ title: "", priority: "low", tags: [] });
    expect(coerceDraft(ScopeSchema, scopeFields, empty)).toEqual({
      title: "",
      priority: "low",
      tags: [],
    });
    const invalid = validateDraft(ScopeSchema, scopeFields, {
      ...empty,
      title: "Bay",
    });
    expect(invalid).toEqual({
      success: false,
      errors: { tags: "Pick at least one tag" },
      formError: null,
    });
    const valid = validateDraft(ScopeSchema, scopeFields, {
      ...empty,
      title: "Bay",
      tags: ["electrical"],
    });
    expect(valid).toEqual({
      success: true,
      data: { title: "Bay", priority: "low", tags: ["electrical"] },
    });
  });

  it("tracks structural equality for isDirty on array and object values", () => {
    const onSubmit = vi.fn();
    const form = renderHook(
      () =>
        useRecordForm<typeof ScopeSchema, ScopeInput>({
          schema: ScopeSchema,
          fields: scopeFields,
          initialValues: { title: "Bay", priority: "low", tags: ["a", "b"] },
          onSubmit,
        }),
      undefined,
    );
    expect(form.current.isDirty).toBe(false);
    act(() => form.current.setValue("tags", ["a", "c"]));
    expect(form.current.isDirty).toBe(true);
    act(() => form.current.setValue("tags", ["a", "b"]));
    expect(form.current.isDirty).toBe(false);
  });

  it("renders per-field and form-level custom renderers, fullWidth, columns, and footerSlot", async () => {
    const onSubmit = vi.fn();
    render(
      <UIProvider reducedMotion>
        <RecordForm<typeof ScopeSchema, ScopeInput>
          schema={ScopeSchema}
          fields={scopeFields}
          initialValues={{ title: "Dock repair" }}
          columns={{ sm: 1, md: 2 }}
          footerSlot={<Text testID="draft-status">Draft saved</Text>}
          renderField={({ field, value, onChange, error }) =>
            field.name === "tags" ? (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  testID="add-tag"
                  onPress={() => onChange(["safety"])}
                >
                  {`Tags: ${Array.isArray(value) ? value.join(",") : ""}`}
                </Button>
                {error && <Text role="alert">{error}</Text>}
              </>
            ) : null
          }
          onSubmit={onSubmit}
          submitLabel="Save scope"
        />
      </UIProvider>,
    );

    expect(getComputedStyle(getTestId("field-wrapper-tags")).width).toBe(
      "100%",
    );
    expect(getTestId("form-footer-slot").textContent).toContain("Draft saved");
    press(getTestId("add-tag"));
    await act(async () => press(getTestId("form-submit")));
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
      title: "Dock repair",
      priority: "low",
      tags: ["safety"],
    });
  });

  it("forwards scrollRef and scrollEnabled only when provided", () => {
    const scrollRef = createRef<ScrollViewInstance>();
    const { rerender } = render(
      <UIProvider reducedMotion>
        <RecordForm
          schema={z.object({ title: z.string() })}
          fields={[{ name: "title", label: "Title", type: "text" }]}
          onSubmit={vi.fn()}
        />
      </UIProvider>,
    );
    expect(
      document.querySelector<HTMLElement>('[role="form"]')?.style.overflow,
    ).not.toBe("scroll");
    expect(scrollRef.current).toBeNull();

    rerender(
      <UIProvider reducedMotion>
        <RecordForm
          schema={z.object({ title: z.string() })}
          fields={[{ name: "title", label: "Title", type: "text" }]}
          scrollRef={scrollRef}
          scrollEnabled={false}
          onSubmit={vi.fn()}
        />
      </UIProvider>,
    );
    expect(scrollRef.current).toBeTruthy();
  });
});
