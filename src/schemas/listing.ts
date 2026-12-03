import { z } from "zod";

import { CATEGORIES, CONDITIONS } from "@/types/listing";

// The rules for a listing form. Sell and Edit Listing BOTH use this schema,
// so the rules and the error messages are the same on both screens.
// Price is text here because it comes from a text box. Use Number() when saving.

export const listingSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "The title must be at least 3 characters.")
    .max(80, "The title can be at most 80 characters."),

  description: z
    .string()
    .trim()
    .min(10, "The description must be at least 10 characters.")
    .max(1000, "The description can be at most 1000 characters."),

  price: z
    .string()
    .trim()
    .min(1, "Please enter a price.")
    .refine((value) => !isNaN(Number(value)), "The price must be a number.")
    .refine((value) => Number(value) > 0, "The price must be greater than 0."),

  category: z.enum(CATEGORIES, { error: "Please choose a category." }),

  condition: z.enum(CONDITIONS, { error: "Please choose a condition." }),

  location: z
    .string()
    .trim()
    .max(80, "The location can be at most 80 characters."),
});

// The type of the form values, created from the schema.
export type ListingFormValues = z.infer<typeof listingSchema>;
