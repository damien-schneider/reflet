import { redirect } from "next/navigation";

/** The dashboard asks who you are, with the form for both. */
export default function SignInPage() {
  redirect("/dashboard");
}
