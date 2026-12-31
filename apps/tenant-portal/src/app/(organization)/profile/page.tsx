import { getMessages } from "@occasio/i18n";
import { readLocale } from "@occasio/web/server";
import { requireGuest } from "@/api/server";
import { ProfileForm } from "@/guest/profile-form";

export default async function ProfilePage() {
  const guest = await requireGuest("/profile");
  const texts = getMessages(await readLocale()).profile;
  return (
    <div className="mx-auto grid max-w-xl grid-cols-1 gap-6">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">{texts.title}</h1>
        <p className="text-muted-foreground">{texts.introduction}</p>
      </header>
      <ProfileForm guest={guest} />
    </div>
  );
}
