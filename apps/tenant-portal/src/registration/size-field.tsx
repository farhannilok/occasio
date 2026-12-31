import { type ClothingSize, clothingSizeSchema } from "@occasio/contracts";
import { Field, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@occasio/ui";
import { useLocale } from "@/locale/locale-provider";
import { formatSize } from "./format-size";

interface SizeFieldProps {
  label: string;
  error: string | undefined;
  size: ClothingSize | undefined;
  onChange: (size: ClothingSize) => void;
}

export function SizeField({ label, error, size, onChange }: SizeFieldProps) {
  const { locale, messages } = useLocale();
  return (
    <Field label={label} required error={error}>
      {(control) => (
        <Select
          value={size ?? ""}
          onValueChange={(chosen) => onChange(clothingSizeSchema.parse(chosen))}
        >
          <SelectTrigger {...control} className="w-full">
            <SelectValue placeholder={messages.registration.chooseSize} />
          </SelectTrigger>
          <SelectContent>
            {clothingSizeSchema.options.map((option) => (
              <SelectItem key={option} value={option}>
                {formatSize(option, locale)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </Field>
  );
}
