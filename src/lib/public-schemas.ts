import { z } from "zod";
import { FORMS, INCOTERMS } from "@/config/trade";

export const quoteRequestSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(100),
  company: z.string().trim().min(2, "Enter your company").max(120),
  email: z.string().trim().email("Enter a valid email").max(255),
  phone: z.string().trim().max(30).regex(/^[+0-9 ()-]*$/, "Digits, spaces and + only").optional().or(z.literal("")),
  country: z.string().trim().min(2, "Enter your country").max(60),
  species: z.string().trim().min(2, "Choose a species").max(80),
  form: z.enum(FORMS),
  grade: z.string().trim().max(60).optional().or(z.literal("")),
  volume: z.number({ message: "Enter a volume" }).positive("Volume must be above 0").max(100000),
  volume_unit: z.enum(["m3", "cuft"]),
  destination_port: z.string().trim().max(80).optional().or(z.literal("")),
  incoterm: z.enum(INCOTERMS),
  message: z.string().trim().max(2000).optional().or(z.literal("")),
  website: z.string().max(0).optional().or(z.literal("")), // honeypot: must stay empty
});
export type QuoteRequest = z.infer<typeof quoteRequestSchema>;

export const acceptSchema = z.object({
  token: z.string().uuid(),
  name: z.string().trim().min(3, "Type your full name").max(100),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date"),
  agree: z.literal(true, { message: "Tick to confirm" }),
});
