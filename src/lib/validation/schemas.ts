import { z } from "zod";

const safeHttpsUrl = z
  .string()
  .trim()
  .url("Must be a valid URL")
  .refine(
    (val) => {
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "URL must use https://" }
  );

const optionalSafeUrl = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val === "" ? undefined : val))
  .pipe(safeHttpsUrl.optional());

export const evmAddressSchema = z
  .string()
  .trim()
  .regex(/^0x[a-fA-F0-9]{40}$/, "Invalid EVM contract address (must be 0x + 40 hex chars)");

export const projectSubmissionSchema = z.object({
  projectName: z
    .string()
    .trim()
    .min(2, "Project name must be at least 2 characters")
    .max(80, "Project name must be at most 80 characters"),
  logoUrl: optionalSafeUrl,
  tagline: z
    .string()
    .trim()
    .min(10, "Short description must be at least 10 characters")
    .max(160, "Short description must be at most 160 characters"),
  description: z
    .string()
    .trim()
    .min(30, "Detailed description must be at least 30 characters")
    .max(3000, "Detailed description must be at most 3000 characters"),
  website: safeHttpsUrl,
  documentationUrl: optionalSafeUrl,
  twitterUrl: optionalSafeUrl,
  discordUrl: optionalSafeUrl,
  telegramUrl: optionalSafeUrl,
  githubUrl: optionalSafeUrl,
  categoryId: z.string().trim().min(1, "Category is required"),
  networkId: z.string().trim().min(1, "Network is required"),
  contractAddresses: z
    .array(evmAddressSchema)
    .max(10, "Maximum 10 contract addresses per submission")
    .optional()
    .default([]),
  contactEmail: z.string().trim().email("Valid contact email is required"),
  auditLinks: z
    .array(safeHttpsUrl)
    .max(5, "Maximum 5 audit links")
    .optional()
    .default([]),
});

export const adminProjectPatchSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  tagline: z.string().trim().min(10).max(160).optional(),
  description: z.string().trim().min(20).max(3000).optional(),
  status: z.enum(["ACTIVE", "BETA", "UPCOMING", "ARCHIVED"]).optional(),
  verificationStatus: z
    .enum(["LISTED", "OFFICIAL_LINKS_CHECKED", "CONTRACT_VERIFIED"])
    .optional(),
  featured: z.boolean().optional(),
  contractSourceNote: z.string().trim().max(500).optional().nullable(),
});

export const adminRejectSchema = z.object({
  reviewNotes: z.string().trim().min(3, "Provide a brief reason for rejection").max(500),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(4),
});

export type ProjectSubmissionInput = z.infer<typeof projectSubmissionSchema>;
export type AdminProjectPatchInput = z.infer<typeof adminProjectPatchSchema>;
