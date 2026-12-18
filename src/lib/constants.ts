export const LANGUAGE_CODES = [
  "en","es","fr","de","it","pt","nl","sv","da","no","fi","pl","cs","sk","hu","ro","bg","el",
  "tr","ru","uk","ar","he","fa","hi","bn","ur","ta","te","th","vi","id","ms","tl","zh","ja",
  "ko","sw","af","ca","eu","gl","hr","sr","sl","lt","lv","et","is","ga","cy","la","eo",
];

export const COUNTRY_CODES =
  "AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FR GA GB GD GE GH GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MK ML MM MN MO MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PR PS PT PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VN VU WS XK YE ZA ZM ZW".split(
    " "
  );

export const LEVELS = [
  { value: "A1", label: "A1 · Principiante" },
  { value: "A2", label: "A2 · Principiante" },
  { value: "B1", label: "B1 · Intermedio" },
  { value: "B2", label: "B2 · Intermedio" },
  { value: "C1", label: "C1 · Avanzado" },
  { value: "C2", label: "C2 · Avanzado" },
] as const;

export const MODES = [
  { value: "face_to_face", label: "Presencial" },
  { value: "online", label: "Chat de texto, voz o video" },
] as const;

export const CHAT_APPS = [
  { value: "discord", label: "Discord" },
  { value: "zoom", label: "Zoom" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "skype", label: "Skype" },
  { value: "telegram", label: "Telegram" },
  { value: "google_meet", label: "Google Meet" },
  { value: "teams", label: "Microsoft Teams" },
  { value: "messenger", label: "Messenger" },
  { value: "signal", label: "Signal" },
  { value: "facetime", label: "FaceTime" },
  { value: "line", label: "LINE" },
  { value: "wechat", label: "WeChat" },
  { value: "other", label: "Otra" },
] as const;

export const GENDERS = [
  { value: "female", label: "Mujer" },
  { value: "male", label: "Hombre" },
  { value: "other", label: "Otro" },
] as const;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function languageName(code: string, locale = "es") {
  try {
    return cap(new Intl.DisplayNames([locale], { type: "language" }).of(code) ?? code);
  } catch {
    return code;
  }
}

export function countryName(code: string | null, locale = "es") {
  if (!code) return "";
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

export function timezones(): string[] {
  try {
    return (Intl as unknown as { supportedValuesOf(k: string): string[] }).supportedValuesOf("timeZone");
  } catch {
    return [];
  }
}

export const chatAppLabel = (v: string) => CHAT_APPS.find((a) => a.value === v)?.label ?? v;
