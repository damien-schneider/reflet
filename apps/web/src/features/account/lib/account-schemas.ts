import { z } from "zod";

const MAX_NAME_LENGTH = 100;

/** What other people read next to somebody’s requests and comments. */
export const nameSchema = z
  .string()
  .trim()
  .min(1, "Enter your name")
  .max(MAX_NAME_LENGTH, `Use a name of up to ${MAX_NAME_LENGTH} characters`)
  // The portal hides a name that is an address, so nobody would see one.
  .refine((name) => !name.includes("@"), "Enter a name, not an email address");

export const updateProfileSchema = z.object({
  avatarUrl: z
    .string()
    .url("Enter a full URL, starting with https://")
    .optional()
    .or(z.literal("")),
  name: nameSchema,
});

export const updateEmailSchema = z.object({
  newEmail: z.string().email("Enter a valid email address"),
});

export const updatePasswordSchema = z
  .object({
    confirmPassword: z.string().min(1, "Re-enter your new password"),
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: z.string().min(8, "Use at least 8 characters"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords don’t match",
    path: ["confirmPassword"],
  });

export type UpdateProfileForm = z.infer<typeof updateProfileSchema>;
export type UpdateEmailForm = z.infer<typeof updateEmailSchema>;
export type UpdatePasswordForm = z.infer<typeof updatePasswordSchema>;
