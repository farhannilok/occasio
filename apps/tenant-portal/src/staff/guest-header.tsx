import type { StaffRegistration } from "@occasio/contracts";
import { getMessages, type Locale, toLocaleDigits } from "@occasio/i18n";
import { Button } from "@occasio/ui";
import { Briefcase, GraduationCap, type LucideIcon, Mail, Phone, UserRound } from "lucide-react";
import { GuestPhoto } from "@/guest/guest-photo";
import { PaymentBadge } from "./payment-badge";
import { RemovePhotoButton } from "./remove-photo-button";

interface GuestHeaderProps {
  registration: StaffRegistration;
  canRemovePhoto: boolean;
  locale: Locale;
}

/** Who the guest is, and how to reach them. */
export function GuestHeader({ registration, canRemovePhoto, locale }: GuestHeaderProps) {
  const messages = getMessages(locale);
  const texts = messages.profile;
  const { guest } = registration;
  const phone = toLocaleDigits(guest.phone, locale);
  const profession = [guest.designation, guest.workplace].filter(Boolean).join(", ");

  return (
    <section className="overflow-hidden rounded-2xl border bg-card shadow-xs">
      <div className="h-20 bg-primary/15" />
      <div className="flex flex-col gap-5 px-5 pb-6 sm:flex-row sm:px-7">
        {guest.photoImageId ? (
          <GuestPhoto
            photoImageId={guest.photoImageId}
            path={`/staff/registrations/${registration.id}/photo`}
            className="-mt-12 w-28 self-start rounded-xl border-4 border-card bg-card"
          />
        ) : (
          <div className="-mt-12 grid aspect-3/4 w-28 shrink-0 place-content-center self-start rounded-xl border-4 border-card bg-muted text-muted-foreground">
            <UserRound aria-hidden="true" className="size-12 stroke-1" />
          </div>
        )}

        <div className="grid min-w-0 grow content-start gap-4 sm:pt-5">
          <div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="text-2xl font-semibold wrap-anywhere">{guest.name ?? phone}</h1>
              <PaymentBadge status={registration.status} locale={locale} />
            </div>
            {guest.nickname && (
              <p className="text-muted-foreground">
                {texts.nickname}: {guest.nickname}
              </p>
            )}
          </div>
          {(profession || guest.institute) && (
            <dl className="grid gap-2">
              <Fact icon={Briefcase} label={texts.designation} value={profession} />
              <Fact icon={GraduationCap} label={texts.institute} value={guest.institute} />
            </dl>
          )}
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <a href={`tel:${guest.phone}`}>
                <Phone aria-hidden="true" />
                {phone}
              </a>
            </Button>
            {guest.contactEmail && (
              <Button asChild variant="outline" className="max-w-full">
                <a href={`mailto:${guest.contactEmail}`}>
                  <Mail aria-hidden="true" />
                  <span className="truncate">{guest.contactEmail}</span>
                </a>
              </Button>
            )}
            {canRemovePhoto && guest.photoImageId && (
              <RemovePhotoButton registrationId={registration.id} />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/** The icon says what it is. Screen readers get the label instead. */
function Fact({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string | null;
}) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-2">
      <dt title={label}>
        <Icon aria-hidden="true" className="mt-1 size-4 text-muted-foreground" />
        <span className="sr-only">{label}</span>
      </dt>
      <dd className="min-w-0 wrap-anywhere">{value}</dd>
    </div>
  );
}
