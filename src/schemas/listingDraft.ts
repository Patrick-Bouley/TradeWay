import { z } from "zod";

import { CATEGORIES, CONDITIONS } from "@/types/listing";

// looser rules used only when saving a draft, so every field here is optional. 
// Anything the user did type still has to make sense (for example, a price must be a number above 0).
// Publishing still uses the full listingSchema from "@/schemas/listing".

export const listingDraftSchema = z.object({
  title: z
    .string()
    .trim()
    .max(80, "The title can be at most 80 characters.")
    .optional(),

  description: z
    .string()
    .trim()
    .max(1000, "The description can be at most 1000 characters.")
    .optional(),

  // Empty is fine. If something was typed, it must be a number above 0.
  price: z
    .string()
    .trim()
    .optional()
    .refine(
      (value) => !value || (!isNaN(Number(value)) && Number(value) > 0),
      "If you add a price, it must be a number greater than 0.",
    ),

  category: z.enum(CATEGORIES).optional(),

  condition: z.enum(CONDITIONS).optional(),

  location: z
    .string()
    .trim()
    .max(80, "The location can be at most 80 characters.")
    .optional(),
});

export type ListingDraftValues = z.infer<typeof listingDraftSchema>;
