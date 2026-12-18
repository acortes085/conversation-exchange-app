import Link from "next/link";
import { ArrowRight, MapPin, MessageCircle, Star } from "lucide-react";
import { Button } from "@/components/ui/button";

const steps = [
  {
    icon: MapPin,
    title: "Encuentra a tu compañero",
    text: "Filtra por idioma nativo, idioma que aprende, país, ciudad y modalidad.",
  },
  {
    icon: MessageCircle,
    title: "Habla en tiempo real",
    text: "Chat privado integrado, o quedad en persona o por Discord, Zoom y más.",
  },
  {
    icon: Star,
    title: "Confía con reseñas",
    text: "Después de conversar, valora a tu compañero para ayudar a la comunidad.",
  },
];

export default function Home() {
  return (
    <main>
      <section className="border-b bg-gradient-to-b from-secondary to-background dark:from-brand/40">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-6 px-4 py-20 text-center">
          <h1 className="text-balance text-4xl font-extrabold tracking-tight sm:text-5xl">
            Practica idiomas con hablantes nativos
          </h1>
          <p className="max-w-xl text-pretty text-lg text-muted-foreground">
            Tú enseñas tu idioma, ellos te enseñan el suyo. Quedad en persona o chatead en línea.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button nativeButton={false} render={<Link href="/login" />} size="lg" className="bg-cta text-cta-foreground hover:bg-cta/90">
              Empezar <ArrowRight className="size-4" />
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-4 px-4 py-14 sm:grid-cols-3">
        {steps.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex flex-col gap-2 rounded-xl border bg-card p-5">
            <span className="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary">
              <Icon className="size-5" />
            </span>
            <h2 className="font-semibold">{title}</h2>
            <p className="text-sm text-muted-foreground">{text}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
