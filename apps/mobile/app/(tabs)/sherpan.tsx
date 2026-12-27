import { useState } from "react";
import { KeyboardAvoidingView, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useScores } from "@/components/scores-context";
import { todayKey } from "@/lib/exam-date";
import { useLarare } from "@/lib/larare/use-larare";
import { useAuth } from "@/lib/supabase/auth-context";
import { AuthForm } from "~/components/auth-form";
import { PanelLeft } from "~/components/icons";
import { SessionExpiredNotice } from "~/components/session-expired-notice";
import { Consent } from "~/components/sherpan/consent";
import { LessonView } from "~/components/sherpan/lesson-view";
import { LessonsPanel } from "~/components/sherpan/lessons-panel";
import { PlanView } from "~/components/sherpan/plan-view";
import { Sheet } from "~/components/sherpan/sheet";
import { StartView } from "~/components/sherpan/start-view";
import { Loading, Screen, Txt } from "~/components/ui";
import { confirmAction } from "~/lib/confirm";
import { giveConsent, hasConsent } from "~/lib/sherpan-consent";
import { useRevision } from "~/lib/use-revision";
import { useTheme } from "~/theme/theme";

export default function SherpanScreen() {
  const { user, loading } = useAuth();
  // Godkännandet kan ha tagits tillbaka under Profil.
  useRevision();
  const [, setAccepted] = useState(0);

  if (loading) {
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  }
  if (!user) {
    return (
      <Screen automaticallyAdjustKeyboardInsets>
        <View style={{ gap: 6 }}>
          <Txt variant="title">Sherpan</Txt>
          <Txt tone="inkSoft">Din AI-lärare, som tar reda på vad du redan kan och sedan går igenom ett moment i taget. Logga in för att använda Sherpan.</Txt>
        </View>
        <SessionExpiredNotice />
        <AuthForm />
      </Screen>
    );
  }
  if (!hasConsent(user.id)) {
    return (
      <Consent
        onAccept={() => {
          giveConsent(user.id);
          setAccepted((n) => n + 1);
        }}
      />
    );
  }
  return <Sherpan userId={user.id} />;
}

function Sherpan({ userId }: { userId: string }) {
  const { c } = useTheme();
  const { top } = useSafeAreaInsets();
  const larare = useLarare(useScores());
  const { lessons, activeId, opened, plan, planOpen, bankReady, listOpen, setListOpen, now } = larare;
  const active = lessons.find((l) => l.id === activeId);

  function remove(id: string) {
    const title = lessons.find((l) => l.id === id)?.title ?? "lektionen";
    confirmAction(`Ta bort "${title}"?`, "Det går inte att ångra.", "Ta bort", () => larare.remove(id));
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: c.paper, paddingTop: top }}>
      <View style={{ minHeight: 52, flexDirection: "row", alignItems: "center", paddingRight: 16, borderBottomWidth: 2, borderColor: c.line }}>
        <Pressable role="button" aria-label="Visa lektioner" onPress={() => setListOpen(true)} style={{ width: 52, height: 48, alignItems: "center", justifyContent: "center" }}>
          <PanelLeft size={22} color={c.ink} />
        </Pressable>
        <Txt variant="heading" numberOfLines={1} style={{ flex: 1 }}>
          {active?.title ?? (planOpen ? "Min plan" : "Sherpan")}
        </Txt>
      </View>
      <View style={{ flex: 1 }}>
        {opened.map((id) => {
          const lesson = lessons.find((l) => l.id === id);
          return lesson ? (
            <LessonView
              key={id}
              lesson={lesson}
              visible={id === activeId}
              bankReady={bankReady}
              onChange={larare.change}
              kvar={larare.kvar}
              onKvar={larare.setKvar}
              hasPlan={plan !== null}
              onSavePlan={larare.approvePlan}
              onOpenPlan={larare.openPlan}
              maySend={() => hasConsent(userId)}
            />
          ) : null;
        })}
        {activeId === null && planOpen ? (
          <PlanView
            plan={plan}
            basis={larare.basis()}
            today={todayKey(new Date(now))}
            ready={bankReady}
            onAdjust={larare.adjustPlan}
            onKeep={larare.keep}
            onStart={larare.startPass}
            onToggle={larare.togglePass}
            canResume={larare.canResume}
          />
        ) : null}
        {activeId === null && !planOpen ? <StartView suggestion={larare.suggestion()} onFollow={larare.follow} mode={larare.mode} onMode={larare.setMode} ready={bankReady} onStart={larare.start} /> : null}
      </View>
      <Sheet open={listOpen} onClose={() => setListOpen(false)} title="Lektioner">
        <LessonsPanel lessons={lessons} activeId={activeId} now={now} onNew={() => larare.startNew(null)} onPlan={larare.openPlan} onOpen={larare.open} onDelete={remove} />
      </Sheet>
    </KeyboardAvoidingView>
  );
}
