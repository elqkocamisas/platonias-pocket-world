import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { useAuth } from "@/lib/auth-context";
import { AuthProvider } from "@/lib/auth-provider";

function AuthProbe() {
  const { session, loading } = useAuth();
  if (loading) return <p>cargando</p>;
  return <p>{session ? "con sesión" : "sin sesión"}</p>;
}

beforeEach(() => {
  localStorage.clear();
});

describe("Proveedor de autenticación", () => {
  it("deja de cargar y expone la sesión nula cuando no hay usuario", async () => {
    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByText("sin sesión")).toBeInTheDocument());
  });
});
