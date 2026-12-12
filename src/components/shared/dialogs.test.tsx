import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ReasonDialog } from "./dialogs";

function Harness({ onSubmit }: { onSubmit: (reason: string) => Promise<unknown> }) {
  const [open, setOpen] = React.useState(true);
  return (
    <>
      <span data-testid="state">{open ? "open" : "closed"}</span>
      <ReasonDialog open={open} onOpenChange={setOpen} title="Reject submission?" confirmLabel="Reject" onSubmit={onSubmit} />
    </>
  );
}

describe("<ReasonDialog>", () => {
  it("requires a reason before submitting", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn(async () => undefined);
    render(<Harness onSubmit={onSubmit} />);

    await user.click(screen.getByRole("button", { name: "Reject" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/at least 3 characters/i);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits the trimmed reason and closes on success", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn(async () => undefined);
    render(<Harness onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText("Reason"), "   Blurry screenshot   ");
    await user.click(screen.getByRole("button", { name: "Reject" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith("Blurry screenshot"));
    await waitFor(() => expect(screen.getByTestId("state")).toHaveTextContent("closed"));
  });

  it("stays open when the action fails", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn(async () => {
      throw new Error("Server error");
    });
    render(<Harness onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText("Reason"), "Duplicate evidence");
    await user.click(screen.getByRole("button", { name: "Reject" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(screen.getByTestId("state")).toHaveTextContent("open");
  });
});
