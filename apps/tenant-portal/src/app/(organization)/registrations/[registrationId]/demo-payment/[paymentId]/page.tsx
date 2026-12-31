import { notFound, redirect } from "next/navigation";
import { readRegistration, requireGuest } from "@/api/server";
import { DemoPayment } from "@/registration/demo-payment";
import { readRegistrationStage } from "@/registration/registration-stage";

export default async function DemoPaymentPage({
  params,
}: PageProps<"/registrations/[registrationId]/demo-payment/[paymentId]">) {
  const { registrationId, paymentId } = await params;
  await requireGuest(`/registrations/${registrationId}`);
  const registration = await readRegistration(registrationId);
  if (!registration) notFound();
  // Already paid, or too late: the registration's own page knows what comes next.
  if (readRegistrationStage(registration) !== "waitingForPayment") {
    redirect(`/registrations/${registrationId}`);
  }

  return (
    <div className="mx-auto max-w-md">
      <DemoPayment registration={registration} paymentId={paymentId} />
    </div>
  );
}
