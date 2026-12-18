// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Login, ActionForm } from "./dialogs";
import { actions } from "./forms";

HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
afterEach(cleanup);
describe("workspace forms", () => {
  it("validates credentials before issuing a request", async () => {
    render(<Login onClose={() => {}} onLogin={() => {}} />);
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "person@example.test" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "short" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toContain("at least 10"),
    );
  });
  it("submits maintenance with the selected lease and shows the result", async () => {
    const execute = vi.fn().mockResolvedValue({});
    const action = actions.find((x) => x.id === "maintenance")!;
    render(
      <ActionForm
        action={action}
        execute={execute}
        onClose={() => {}}
        options={{ leases: [{ id: "fixture", label: "Lease A" }] }}
      />,
    );
    fireEvent.change(screen.getByLabelText("Lease"), {
      target: { value: "fixture" },
    });
    fireEvent.change(screen.getByLabelText("Describe the issue"), {
      target: { value: "Faucet leaks" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toContain("Saved"),
    );
    expect(execute).toHaveBeenCalledWith("/actions/maintenance", {
      lease_id: "fixture",
      description: "Faucet leaks",
    });
  });
});
