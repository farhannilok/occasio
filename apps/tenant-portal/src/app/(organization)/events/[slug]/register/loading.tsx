import { Skeleton } from "@occasio/ui";
import { LoadingArea } from "@/components/loading-area";

export default function RegisterLoading() {
  return (
    <LoadingArea className="mx-auto grid max-w-xl gap-6">
      <Skeleton className="h-14 w-64" />
      <Skeleton className="h-96 rounded-2xl" />
    </LoadingArea>
  );
}
