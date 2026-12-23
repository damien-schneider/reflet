import { z } from "zod";
import { nameSchema } from "@/features/account/lib/account-schemas";

const MIN_PASSWORD_LENGTH = 8;
export const PASSWORD_LENGTH_HINT = `At least ${MIN_PASSWORD_LENGTH} characters`;
export const PASSWORDS_DIFFER = "Passwords do not match";

export const emailSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your email address")
    .email("Enter a valid email address, like name@company.com"),
});

/** No minimum length: an older account may have a shorter password. */
export const signInSchema = z.object({
  password: z.string().min(1, "Enter your password"),
});

const passwordTwice = z.object({
  confirmPassword: z.string().min(1, "Enter the password again"),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters`),
});

const isSameTwice = ({
  confirmPassword,
  password,
}: z.infer<typeof passwordTwice>) => password === confirmPassword;

const AT_THE_SECOND = { message: PASSWORDS_DIFFER, path: ["confirmPassword"] };

export const newPasswordSchema = passwordTwice.refine(
  isSameTwice,
  AT_THE_SECOND
);

export const newAccountSchema = passwordTwice
  .extend({ name: nameSchema })
  .refine(isSameTwice, AT_THE_SECOND);

export type EmailForm = z.infer<typeof emailSchema>;
export type SignInForm = z.infer<typeof signInSchema>;
export type NewPasswordForm = z.infer<typeof newPasswordSchema>;
export type NewAccountForm = z.infer<typeof newAccountSchema>;

/** Still a prefix of the password: they are typing it, not getting it wrong. */
export const passwordsDiffer = ({
  confirmPassword,
  password,
}: NewPasswordForm) => !password.startsWith(confirmPassword);
