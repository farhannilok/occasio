import { type Goody, goodySchema, MAX_GOODIES } from "@occasio/contracts";
import { fillMessage, toLocaleDigits } from "@occasio/i18n";
import { Button, CheckboxField, TextField } from "@occasio/ui";
import { Gift, X } from "lucide-react";
import { useLocale } from "@/locale/locale-provider";

interface GoodiesFieldsProps {
  goodies: Goody[];
  onChange: (goodies: Goody[]) => void;
  showsErrors: boolean;
}

/** What everyone with this ticket receives. Many events give nothing, so it starts empty. */
export function GoodiesFields({ goodies, onChange, showsErrors }: GoodiesFieldsProps) {
  const { locale, messages } = useLocale();
  const texts = messages.staff;

  function change(index: number, changed: Partial<Goody>) {
    onChange(goodies.map((goody, at) => (at === index ? { ...goody, ...changed } : goody)));
  }

  return (
    <fieldset className="grid grid-cols-1 gap-3">
      <legend className="font-medium">{texts.goodies}</legend>
      <p className="text-sm text-muted-foreground">{texts.goodiesHint}</p>
      {goodies.map((goody, index) => {
        const describeName = (name: "nameBn" | "nameEn") => ({
          value: goody[name],
          error:
            showsErrors && !goodySchema.shape[name].safeParse(goody[name]).success
              ? texts.fieldInvalid
              : undefined,
        });
        return (
          <div
            // Every value comes from the list itself, so the position is a safe key here.
            key={index}
            className="relative grid grid-cols-1 gap-4 rounded-lg border p-4 pr-12 sm:grid-cols-2"
          >
            <TextField
              required
              label={texts.goodyNameBn}
              {...describeName("nameBn")}
              onChange={(event) => change(index, { nameBn: event.target.value })}
            />
            <TextField
              required
              label={texts.goodyNameEn}
              {...describeName("nameEn")}
              onChange={(event) => change(index, { nameEn: event.target.value })}
            />
            <CheckboxField
              label={texts.goodyNeedsSize}
              checked={goody.needsSize}
              onCheckedChange={(checked) => change(index, { needsSize: checked === true })}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="absolute top-2 right-2"
              aria-label={fillMessage(texts.removeGoody, {
                number: toLocaleDigits(String(index + 1), locale),
              })}
              onClick={() => onChange(goodies.filter((_, at) => at !== index))}
            >
              <X aria-hidden="true" />
            </Button>
          </div>
        );
      })}
      {goodies.length < MAX_GOODIES && (
        <Button
          type="button"
          variant="outline"
          className="justify-self-start"
          onClick={() => onChange([...goodies, { nameBn: "", nameEn: "", needsSize: false }])}
        >
          <Gift aria-hidden="true" />
          {texts.addGoody}
        </Button>
      )}
    </fieldset>
  );
}
