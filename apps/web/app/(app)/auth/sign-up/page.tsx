import { redirect } from "next/navigation";
import { authPath } from "@/features/auth/lib/auth-trip";

/** One form for both: whether an account is new follows from the email. */
export default function SignUpPage() {
  redirect(authPath("sign-in"));
}
