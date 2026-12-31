import { Skeleton } from "@occasio/ui";
import { LoadingArea } from "@/components/loading-area";

export default function GateLoading() {
  return (
    <LoadingArea className="mx-auto grid w-full max-w-md gap-6">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-16" />
      <Skeleton className="h-[32rem] rounded-2xl" />
    </LoadingArea>
  );
}
