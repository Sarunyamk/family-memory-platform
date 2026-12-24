import {
  BUTTON_BASE_CLASSES,
  BUTTON_SIZE_CLASSES,
  BUTTON_VARIANT_CLASSES,
  type ButtonSize,
  type ButtonVariant,
} from "@/lib/constants/ui/button";
import { joinClassNames } from "@/lib/styles/join-class-names";

export function getButtonClassName(params: {
  variant: ButtonVariant;
  size: ButtonSize;
  className?: string;
}): string {
  return joinClassNames(
    BUTTON_BASE_CLASSES,
    BUTTON_VARIANT_CLASSES[params.variant],
    BUTTON_SIZE_CLASSES[params.size],
    params.className,
  );
}
