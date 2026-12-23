/**
 * Makes the field to write a message in as tall as its text, up to the limit in
 * the styles. Drawing again takes the height away, so it goes after a drawing too.
 */
export const fitToText = (view: ParentNode): void => {
  const field = view.querySelector<HTMLElement>(".composer textarea");
  if (field) {
    field.style.height = "auto";
    field.style.height = `${field.scrollHeight}px`;
  }
};
