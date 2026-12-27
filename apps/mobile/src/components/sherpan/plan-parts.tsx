import { useState } from "react";
import { View } from "react-native";
import { formatDateLong } from "@/lib/exam-date";
import { MAX_THOUGHT_CHARS, type CardAnswer } from "@/lib/larare/lessons";
import { formatPlanDay } from "@/lib/larare/plan";
import type { LektionsplanInput, StudieplanInput, StudieplanPass } from "@/lib/larare/types";
import { SUBTEST_BY_ID } from "@/lib/subtests";
import { useTheme } from "~/theme/theme";
import { Check } from "../icons";
import { TextField } from "../text-field";
import { Button, Card, Txt } from "../ui";
import { Dock } from "./question-dock";

export function passMeta(p: Pick<StudieplanPass, "delprov" | "typ" | "minuter">): string {
  return `${SUBTEST_BY_ID[p.delprov].short} · ${p.typ === "lektion" ? "Lektion" : "Övning"} · ${p.minuter} min`;
}

export const planDay = (date: string) => {
  const day = formatPlanDay(date);
  return day.charAt(0).toLocaleUpperCase("sv-SE") + day.slice(1);
};

export function LaterList({ later }: { later: StudieplanInput["senare"] }) {
  return later.map((s, i) => (
    <View key={i}>
      <Txt variant="smallBold">{s.period}</Txt>
      <Txt variant="small" tone="inkSoft">
        {s.fokus}
      </Txt>
    </View>
  ));
}

/** Sherpans förslag på studieplan i samtalet (verktyget studieplan). */
export function PlanProposal({ plan, answer, onOpenPlan }: { plan: StudieplanInput; answer: CardAnswer | undefined; onOpenPlan: () => void }) {
  const { c } = useTheme();
  return (
    <Card>
      <Txt variant="smallBold" tone="inkMuted">
        Förslag på studieplan
      </Txt>
      <Txt variant="bold">{plan.mal}</Txt>
      <Txt variant="small" tone="inkMuted">
        {plan.tillganglighet}
        {plan.provdatum ? ` · Prov ${formatDateLong(plan.provdatum)}` : ""}
      </Txt>
      {plan.pass.map((p, i) => (
        <View key={i} style={{ borderTopWidth: 2, borderColor: c.line, paddingTop: 10, gap: 2 }}>
          <Txt variant="smallBold" tone="inkMuted">
            {planDay(p.datum)}
          </Txt>
          <Txt variant="bold">{p.titel}</Txt>
          <Txt variant="small" tone="inkMuted">
            {passMeta(p)}
          </Txt>
          <Txt variant="small" tone="inkSoft">
            {p.varfor}
          </Txt>
        </View>
      ))}
      <LaterList later={plan.senare} />
      {answer?.index === 0 ? (
        <Button label="Öppna min plan" onPress={onOpenPlan} />
      ) : answer ? (
        <Txt variant="small" tone="inkMuted">
          Du bad om en ändring: {answer.text}
        </Txt>
      ) : null}
    </Card>
  );
}

/** Medan förslaget väntar: godkänn, eller skriv vad som ska ändras. */
export function PlanDock({ replaces, onAnswer }: { replaces: boolean; onAnswer: (answer: CardAnswer) => void }) {
  const [text, setText] = useState("");
  const written = text.trim();
  return (
    <Dock
      label="Godkänn planen"
      footer={
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Button label="Be om ändring" disabled={!written} style={{ flex: 1 }} onPress={() => onAnswer({ index: 1, text: written, sakerhet: null })} />
          <Button kind="primary" label="Spara planen" disabled={written.length > 0} style={{ flex: 1 }} onPress={() => onAnswer({ index: 0, text: "", sakerhet: null })} />
        </View>
      }
    >
      <TextField
        label="Vill du ändra något?"
        value={text}
        onChangeText={setText}
        multiline
        maxLength={MAX_THOUGHT_CHARS}
        placeholder="Till exempel: kortare på onsdagar, mer NOG"
      />
      {replaces ? (
        <Txt variant="small" tone="inkMuted">
          Ersätter din nuvarande plan.
        </Txt>
      ) : null}
    </Dock>
  );
}

/** Lektionens mål och steg (verktyget lektionsplan). */
export function PlanMap({ plan }: { plan: LektionsplanInput }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 10 }}>
      <Txt variant="smallBold" tone="inkMuted">
        Mål
      </Txt>
      <Txt variant="bold">{plan.mal}</Txt>
      {plan.steg.map((step, i) => {
        const done = i < plan.aktuellt_steg;
        const current = i === plan.aktuellt_steg;
        return (
          <View
            key={i}
            accessible
            aria-label={`Steg ${i + 1}: ${step}${done ? ", klart" : current ? ", pågår" : ""}`}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              borderWidth: 2,
              borderRadius: 14,
              borderStyle: done || current ? "solid" : "dashed",
              borderColor: done || current ? c.brand : c.lineStrong,
              backgroundColor: current ? c.accentSoft : "transparent",
              padding: 12,
            }}
          >
            {done ? <Check size={18} color={c.brand} /> : null}
            <Txt variant={current ? "smallBold" : "small"} tone={done || current ? "ink" : "inkMuted"} style={{ flex: 1 }}>
              {step}
            </Txt>
          </View>
        );
      })}
    </View>
  );
}
