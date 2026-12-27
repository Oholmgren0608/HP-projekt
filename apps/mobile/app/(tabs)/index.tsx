import { router } from "expo-router";
import { ChevronRight, type LucideIcon, Repeat, Target, Timer } from "~/components/icons";
import { useEffect, useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { loadQuestions } from "@/lib/content/questions-provider";
import { dueCards } from "@/lib/error-srs";
import { getGamificationState, refreshToday, visibleStreak } from "@/lib/gamification/engine";
import { formatNorm } from "@/lib/hp-scores";
import { estimateNormFromPercent, loadCountedHistory, prognosisFromExercises } from "@/lib/progress-history";
import { Landscape } from "~/components/landscape";
import { WelcomeBack } from "~/components/restart-results";
import { SessionExpiredNotice } from "~/components/session-expired-notice";
import { Card, Screen, Txt } from "~/components/ui";
import { loadExam } from "~/lib/exam-store";
import { useRevision } from "~/lib/use-revision";
import { useTheme } from "~/theme/theme";

function Shortcut({ icon: Icon, title, text, onPress }: { icon: LucideIcon; title: string; text: string; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable role="button" aria-label={`${title}. ${text}`} onPress={onPress}>
      {({ pressed }) => (
        <Card style={{ flexDirection: "row", alignItems: "center", backgroundColor: pressed ? c.accentSoft : c.card }}>
          <View style={{ width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: c.accentSoft }}>
            <Icon size={22} color={c.brand} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt variant="heading" role={undefined}>
              {title}
            </Txt>
            <Txt variant="small" tone="inkSoft">
              {text}
            </Txt>
          </View>
          <ChevronRight size={20} color={c.inkMuted} />
        </Card>
      )}
    </Pressable>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View accessible style={{ flex: 1, minWidth: 80 }}>
      <Txt variant="title" role={undefined} style={{ fontSize: 26, lineHeight: 32 }}>
        {value}
      </Txt>
      <Txt variant="small" tone="inkSoft">
        {label}
      </Txt>
    </View>
  );
}

export default function Home() {
  const revision = useRevision();
  const [restarted, setRestarted] = useState(0);
  // Felkorten räknas först när banken är laddad: innan dess vet vi inte vilka frågor som finns.
  const [bankReady, setBankReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    void loadQuestions().then(() => {
      if (!cancelled) setBankReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const data = useMemo(() => {
    void revision;
    void restarted;
    refreshToday();
    const game = getGamificationState();
    const exam = loadExam();
    return {
      streak: visibleStreak(game.streak),
      today: game.today.questions,
      prognosis: prognosisFromExercises(loadCountedHistory()),
      due: bankReady ? dueCards().length : 0,
      exam: exam?.progress.phase === "quiz" ? exam : null,
    };
  }, [revision, restarted, bankReady]);

  return (
    <Screen>
      <Landscape />
      <SessionExpiredNotice onSignIn={() => router.navigate("/profil")} />
      <WelcomeBack key={revision} onChange={() => setRestarted((n) => n + 1)} />
      <Card>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          <Stat value={String(data.streak)} label={data.streak === 1 ? "dag i rad" : "dagar i rad"} />
          <Stat value={String(data.today)} label="frågor i dag" />
          <Stat value={data.prognosis ? formatNorm(estimateNormFromPercent(data.prognosis.percent)) : "–"} label="prognos" />
        </View>
        {data.prognosis ? (
          <Txt variant="small" tone="inkMuted">
            Prognosen är en uppskattning från {data.prognosis.n} övningsfrågor.
          </Txt>
        ) : (
          <Txt variant="small" tone="inkMuted">
            Prognosen visas när du har svarat på minst 10 frågor i ett delprov.
          </Txt>
        )}
      </Card>
      {data.exam ? (
        <Shortcut icon={Timer} title="Fortsätt provpasset" text="Tiden fortsätter att gå tills du lämnar in." onPress={() => router.push("/provpass")} />
      ) : null}
      <Shortcut
        icon={Repeat}
        title="Dagens repetition"
        text={!bankReady ? "Laddar frågor…" : data.due === 0 ? "Inga felkort i dag." : data.due === 1 ? "1 felkort att repetera." : `${data.due} felkort att repetera.`}
        onPress={() => router.push("/repetition")}
      />
      <Shortcut icon={Target} title="Öva" text="Välj delprov och antal frågor." onPress={() => router.navigate("/ova")} />
      {data.exam ? null : <Shortcut icon={Timer} title="Helt provpass" text="40 frågor, som på provdagen." onPress={() => router.navigate("/prov")} />}
    </Screen>
  );
}
