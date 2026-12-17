import { z } from "zod";

// No composition requirements: digits alone, letters and symbols are all allowed.
export const accountPasswordSchema = z.string().min(6, "Kata sandi minimal 6 karakter");