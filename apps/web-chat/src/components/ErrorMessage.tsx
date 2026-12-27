import { useText } from "../text/useText";

/** Shows an error code, from the API or from the address, as a sentence. Nothing when it is `null`. */
export function ErrorMessage({ code }: { code: string | null }) {
  const { errors } = useText();
  if (code === null) return null;
  return (
    <p className="error" role="alert">
      {Object.hasOwn(errors, code) ? errors[code as keyof typeof errors] : errors.unknown}
    </p>
  );
}
