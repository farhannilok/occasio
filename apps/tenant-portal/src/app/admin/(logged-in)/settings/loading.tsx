import { Skeleton } from "@occasio/ui";
import { LoadingArea } from "@/components/loading-area";

export default function SettingsLoading() {
  return (
    <LoadingArea className="mx-auto grid max-w-3xl gap-6">
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-48 rounded-2xl" />
      <Skeleton className="h-96 rounded-2xl" />
    </LoadingArea>
  );
}
