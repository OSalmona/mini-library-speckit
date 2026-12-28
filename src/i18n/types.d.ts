import type messages from "../../messages/en.json";
import type { AppFormats } from "./formats";
import type { AppLocale } from "./routing";

declare module "next-intl" {
  interface AppConfig {
    Locale: AppLocale;
    Messages: typeof messages;
    Formats: AppFormats;
  }
}
