import { Skeleton } from "@occasio/ui";
import { CenteredArea } from "@/components/centered-area";
import { LoadingArea } from "@/components/loading-area";

export default function LoginLoading() {
  return (
    <CenteredArea>
      <LoadingArea>
        <Skeleton className="h-80 rounded-2xl" />
      </LoadingArea>
    </CenteredArea>
  );
}
