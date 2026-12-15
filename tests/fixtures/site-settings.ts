import { siteSettingsSchema } from "@/lib/types";

const building = (id: "building-1" | "building-2", label: string, phone: string) => ({
  id,
  label,
  address: `ул. „Примерна“ № ${label.slice(-1)}, гр. София 1000`,
  district: "Примерен район",
  phone,
  email: "example@example.bg",
  workingHours: "07:00 – 19:00 ч. (понеделник – петък)",
  mapsUrl: "https://www.google.com/maps",
});

/** Made-up Настройки, so code tests do not depend on what staff publish. */
export const SITE_SETTINGS_FIXTURE = siteSettingsSchema.parse({
  kindergartenName: "Примерна детска градина",
  shortName: "ДГ Пример",
  eik: "000000000",
  municipality: "Примерна община",
  workingHours: "07:00 – 19:00 ч. (понеделник – петък)",
  email: "example@example.bg",
  admissionsPortalUrl: "https://kg.sofia.bg/",
  caisEopUrl: "https://app.eop.bg/",
  building1: building("building-1", "Сграда 1", "+359 2 000 00 01"),
  building2: building("building-2", "Сграда 2", "+359 2 000 00 02"),
  director: { name: "Име Фамилия", title: "Директор", visitingHours: "Сряда", phone: "+359 2 000 00 03" },
  dpo: { name: "Име Фамилия", email: "example@example.bg", phone: "+359 2 000 00 04" },
});
