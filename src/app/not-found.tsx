import Link from "next/link";
import { Button } from "@/components/ui/primitives";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
      <div className="text-5xl font-bold font-mono text-brand">404</div>
      <h1 className="text-xl font-semibold text-text-primary">Page Not Found</h1>
      <p className="text-sm text-text-secondary max-w-md">
        The Avalanche project, token, or page you requested does not exist in Avax Discovery.
      </p>
      <Link href="/">
        <Button variant="primary">Return Home</Button>
      </Link>
    </div>
  );
}
