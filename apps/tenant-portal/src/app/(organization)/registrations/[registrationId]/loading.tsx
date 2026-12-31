import { Skeleton } from "@occasio/ui";
import { LoadingArea } from "@/components/loading-area";

export default function RegistrationLoading() {
  return (
    <LoadingArea className="mx-auto grid max-w-3xl gap-6">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-96 rounded-3xl" />
    </LoadingArea>
  );
}
