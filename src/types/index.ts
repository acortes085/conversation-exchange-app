export type Mode = "face_to_face" | "online";
export type Level = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export type Profile = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  country: string | null; // código ISO 3166-1 alfa-2, p. ej. "ES"
  state: string | null;
  city: string | null;
  timezone: string | null;
  gender: "male" | "female" | "other" | null;
  birth_year: number | null;
  last_seen_at: string;
  bio: string | null;
  interests: string[];
  modes: Mode[];
  chat_apps: string[];
  rating_avg: number;
  reviews_count: number;
  onboarded: boolean;
  created_at: string;
};

export type ProfileLanguage = {
  id?: string;
  profile_id: string;
  language_code: string;
  kind: "native" | "learning";
  level: Level | null;
};

export type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  read_at: string | null;
  created_at: string;
};

export type Review = {
  id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
};
