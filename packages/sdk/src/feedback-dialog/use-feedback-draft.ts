import { useState } from "react";

export type FeedbackDraft = ReturnType<typeof useFeedbackDraft>;

/** What the visitor typed. `honeypot` is a field only bots fill in. */
export function useFeedbackDraft() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [email, setEmail] = useState("");
  const [honeypot, setHoneypot] = useState("");

  const clear = () => {
    setTitle("");
    setDescription("");
    setEmail("");
    setHoneypot("");
  };

  return {
    clear,
    description,
    email,
    honeypot,
    setDescription,
    setEmail,
    setHoneypot,
    setTitle,
    title,
  };
}
