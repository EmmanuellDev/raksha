export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-sm border border-red-800 bg-red-950 px-3 py-2 text-sm text-red-200">
      {message}
    </p>
  );
}
