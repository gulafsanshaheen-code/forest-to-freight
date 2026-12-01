import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { ensureDemoAccount } from "./demo.server";

const roles = ["admin", "sales", "logistics", "yard", "accounts", "management"] as const;

// Public on purpose: it only ever prepares the six fixed demo accounts.
export const prepareDemoUser = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ role: z.enum(roles) }).parse(d))
  .handler(async ({ data }) => ensureDemoAccount(data.role));
