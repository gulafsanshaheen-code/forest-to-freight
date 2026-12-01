import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { acceptSchema, quoteRequestSchema } from "./public-schemas";
import { acceptPortalQuote, getPublicProduct, listPublicProducts, loadPortalQuote, saveQuoteRequest } from "./public.server";

// Public on purpose: website visitors are not signed in. Input is validated; it only creates a lead.
export const submitQuoteRequest = createServerFn({ method: "POST" })
  .inputValidator((d) => quoteRequestSchema.parse(d))
  .handler(async ({ data }) => saveQuoteRequest(data));

// Public on purpose: the unguessable share token is the customer's access key to one quote.
export const getPortalQuote = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ token: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => loadPortalQuote(data.token));

export const acceptQuoteOnline = createServerFn({ method: "POST" })
  .inputValidator((d) => acceptSchema.parse(d))
  .handler(async ({ data }) => acceptPortalQuote(data.token, data.name, data.date));

// Public on purpose: the catalogue is marketing content; only non-price columns are returned.
export const fetchPublicProducts = createServerFn({ method: "GET" }).handler(async () => listPublicProducts());

export const fetchPublicProduct = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => getPublicProduct(data.id));
