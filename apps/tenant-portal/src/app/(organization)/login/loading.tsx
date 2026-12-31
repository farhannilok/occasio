import { Skeleton } from "@occasio/ui";
import { LoadingArea } from "@/components/loading-area";

export default function LoginLoading() {
  return (
    <LoadingArea className="mx-auto max-w-md">
      <Skeleton className="h-80 rounded-2xl" />
    </LoadingArea>
  );
}
