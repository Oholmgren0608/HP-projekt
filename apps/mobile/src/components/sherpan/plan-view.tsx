import type { ReactNode } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { daysBetween, formatDateLong } from "@/lib/exam-date";
import { reviewReason, type PlanBasis, type PlanPass, type StudyPlan } from "@/lib/larare/plan";
import { useTheme } from "~/theme/theme";
import { Check } from "../icons";
import { Button, Card, Notice, styles, Txt } from "../ui";
import { LaterList, passMeta, planDay } from "./plan-parts";

/** "Min plan": nästa dags pass överst, sedan resten av planen. */
export function PlanView({
  plan,
  basis,
  today,
  ready,
  onAdjust,
  onKeep,
  onStart,
  onToggle,
  canResume,
}: {
  plan: StudyPlan | null;
  basis: PlanBasis;
  today: string;
  ready: boolean;
  onAdjust: (reason?: string) => void;
  onKeep: () => void;
  onStart: (pass: PlanPass) => void;
  onToggle: (pass: PlanPass) => void;
  canResume: (pass: PlanPass) => boolean;
}) {
  if (!plan) {
    return (
      <Page>
        <Txt tone="inkSoft">Du har ingen studieplan än. Sherpan gör en utifrån dina resultat och den tid du har, och du godkänner den innan den sparas.</Txt>
        <Button kind="primary" label="Planera med Sherpan" disabled={!ready} onPress={() => onAdjust()} />
      </Page>
    );
  }

  const open = plan.pass.filter((p) => !p.klar);
  const done = plan.pass.filter((p) => p.klar);
  const nextDay = open[0]?.datum;
  const reason = reviewReason(plan, today, basis);
  const moved = open.filter((p) => p.flyttad).length;
  const daysLeft = plan.provdatum ? daysBetween(today, plan.provdatum) : null;
  const days = [...new Set(open.map((p) => p.datum))];
  // En fylld knapp i vyn: förslaget att se över planen går före dagens pass.
  const first = reason ? undefined : open[0]?.id;
  const row = (p: PlanPass) => (
    <PassRow key={p.id} pass={p} main={p.id === first} ready={ready} resume={canResume(p)} onStart={onStart} onToggle={onToggle} />
  );

  return (
    <Page>
      <View style={{ gap: 4 }}>
        <Txt variant="heading">{plan.mal}</Txt>
        <Txt variant="small" tone="inkMuted">
          {plan.provdatum && daysLeft !== null
            ? daysLeft > 0
              ? `${daysLeft} ${daysLeft === 1 ? "dag" : "dagar"} kvar till provet ${formatDateLong(plan.provdatum)}. `
              : daysLeft === 0
                ? "Provet är i dag. "
                : `Provet var ${formatDateLong(plan.provdatum)}. `
            : ""}
          {plan.tillganglighet}
        </Txt>
      </View>
      {reason ? (
        <Notice tone="plain">
          <Txt>
            {reason.text} {reason.slut ? "Vill du planera vidare?" : "Vill du se över planen?"}
          </Txt>
          <View style={styles.row}>
            {reason.slut ? null : <Button label="Behåll" onPress={onKeep} />}
            <Button kind="primary" label={reason.slut ? "Planera" : "Se över"} disabled={!ready} onPress={() => onAdjust(reason.text)} />
          </View>
        </Notice>
      ) : null}
      {days.map((day) => (
        <Card key={day}>
          <Txt variant="bold" role="heading">
            {day === today ? "I dag" : day === nextDay ? `Nästa pass: ${planDay(day)}` : planDay(day)}
          </Txt>
          {day === nextDay && moved > 0 ? (
            <Txt variant="small" tone="inkMuted">
              {moved === 1 ? "Ett missat pass är framflyttat." : `${moved} missade pass är framflyttade.`}
            </Txt>
          ) : null}
          {open.filter((p) => p.datum === day).map(row)}
        </Card>
      ))}
      {plan.senare.length > 0 ? (
        <Card>
          <Txt variant="bold" role="heading">
            Fram till provet
          </Txt>
          <LaterList later={plan.senare} />
        </Card>
      ) : null}
      {done.length > 0 ? (
        <Card>
          <Txt variant="bold" role="heading">
            Gjorda pass ({done.length})
          </Txt>
          {done.map(row)}
        </Card>
      ) : null}
      <Button label="Ändra planen" disabled={!ready} onPress={() => onAdjust()} />
    </Page>
  );
}

function Page({ children }: { children: ReactNode }) {
  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <View style={styles.column}>{children}</View>
    </ScrollView>
  );
}

function PassRow({ pass, main, ready, resume, onStart, onToggle }: { pass: PlanPass; main: boolean; ready: boolean; resume: boolean; onStart: (pass: PlanPass) => void; onToggle: (pass: PlanPass) => void }) {
  const { c } = useTheme();
  const done = Boolean(pass.klar);
  return (
    <View style={{ borderTopWidth: 2, borderColor: c.line, paddingTop: 10, gap: 8 }}>
      <View style={{ flexDirection: "row", gap: 6 }}>
        <Pressable
          role="checkbox"
          aria-checked={done}
          aria-label={`Klart: ${pass.titel}`}
          onPress={() => onToggle(pass)}
          style={{ width: 44, height: 44, marginLeft: -8, alignItems: "center", justifyContent: "center" }}
        >
          <View style={{ width: 26, height: 26, borderRadius: 9, borderWidth: 2, alignItems: "center", justifyContent: "center", borderColor: done ? c.brand : c.lineStrong, backgroundColor: done ? c.brand : "transparent" }}>
            {done ? <Check size={16} color={c.primaryForeground} /> : null}
          </View>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Txt variant="bold">{pass.titel}</Txt>
          <Txt variant="small" tone="inkMuted">
            {passMeta(pass)}
          </Txt>
          {done ? null : (
            <Txt variant="small" tone="inkSoft">
              {pass.varfor}
            </Txt>
          )}
        </View>
      </View>
      {done && !resume ? null : (
        <Button
          kind={main ? "primary" : "secondary"}
          label={done ? "Visa" : resume ? "Fortsätt" : "Starta"}
          disabled={!resume && !ready}
          onPress={() => onStart(pass)}
        />
      )}
    </View>
  );
}
