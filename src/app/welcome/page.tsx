import type { Metadata } from "next";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PanScene } from "./pan-scene";
import { Portions } from "./portions";
import { Threads } from "./threads";
import { WeekTart } from "./week-tart";
import styles from "./welcome.module.css";

export const metadata: Metadata = {
  title: "PrepaList : tes repas de la semaine et ta liste de courses",
  description: "PrepaList remplit ta semaine avec les plats que tu aimes et en tire la liste de courses.",
};

const RULES = [
  { title: "Tes 5 étoiles reviennent.", text: "Tu notes tes plats. Les meilleurs passent plus souvent, ceux que tu n’aimes pas se font oublier." },
  { title: "Une tarte par semaine.", text: "Une seule, et parfois ses restes le lendemain midi. C’est la règle de la maison." },
  { title: "Les plats longs attendent samedi.", text: "En semaine, on fait simple." },
  { title: "Pas de velouté en août.", text: "Les plats d’hiver restent en hiver, ceux d’été en été." },
];

const CTA = "h-12 px-6 text-base pointer-coarse:h-12";

export default function WelcomePage() {
  return (
    <div className={cn(styles.page, "flex-1 overflow-x-clip")}>
      <header className="sticky top-0 z-10 border-b border-sidebar-border bg-sidebar">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <span className="font-heading text-xl tracking-tight">
            PrepaList<span className="text-accent">.</span>
          </span>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/login" className={buttonVariants({ size: "lg" })}>
              Se connecter
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 pt-12 pb-20 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14 lg:pt-10 lg:pb-28">
          <div>
            <h1 className="text-6xl leading-[0.95] font-semibold tracking-tighter text-balance sm:text-7xl lg:text-8xl">
              On mange quoi&nbsp;? C’est réglé<span className="text-accent">.</span>
            </h1>
            <p className="mt-6 max-w-md text-lg text-muted-foreground sm:text-xl">
              PrepaList remplit ta semaine avec les plats que tu aimes, en tire la liste de courses et t’accompagne en cuisine.
            </p>
            <Actions className="mt-8" />
          </div>
          <PanScene />
        </section>

        <section className="border-y bg-sidebar">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
            <h2 className="max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">Toute la semaine, une seule liste.</h2>
            <p className="mt-4 mb-12 max-w-xl text-lg text-muted-foreground">
              Les tomates de mardi et celles de dimanche s’additionnent. En magasin, tout est rangé par rayon et tu coches au fur et à mesure.
            </p>
            <Threads />
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
          <Portions />
        </section>

        <section className="border-y bg-sidebar">
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-14 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:gap-20 lg:py-28">
            <div>
              <h2 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">Le hasard, mais bien élevé.</h2>
              <dl className="mt-10 space-y-7">
                {RULES.map((rule) => (
                  <div key={rule.title}>
                    <dt className="text-xl font-medium">{rule.title}</dt>
                    <dd className="mt-1 max-w-md text-muted-foreground">{rule.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="mx-auto w-full max-w-lg px-4">
              <WeekTart />
            </div>
          </div>
        </section>

        <section className="mx-auto flex max-w-6xl flex-col items-center px-4 py-24 text-center sm:px-6 lg:py-36">
          <h2 className="text-7xl leading-none font-semibold tracking-tighter sm:text-9xl">
            À table<span className="text-accent">.</span>
          </h2>
          <Actions className="mt-10 justify-center" />
        </section>
      </main>
    </div>
  );
}

function Actions({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-3", className)}>
      <Link href="/register" className={cn(buttonVariants(), CTA)}>
        Créer un compte
      </Link>
      <Link href="/login" className={cn(buttonVariants({ variant: "outline" }), CTA)}>
        Se connecter
      </Link>
    </div>
  );
}
