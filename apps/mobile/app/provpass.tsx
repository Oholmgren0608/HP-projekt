import { router } from "expo-router";
import { useState } from "react";
import { ExamRun } from "~/components/exam-run";
import { Button, Screen, Txt } from "~/components/ui";
import { loadExam } from "~/lib/exam-store";

const leave = () => (router.canGoBack() ? router.back() : router.replace("/prov"));

export default function ExamScreen() {
  const [exam] = useState(loadExam);
  if (!exam) {
    return (
      <Screen>
        <Txt variant="title">Inget pågående pass</Txt>
        <Button kind="primary" label="Till Prov" onPress={() => router.replace("/prov")} />
      </Screen>
    );
  }
  return <ExamRun exam={exam} onLeave={leave} onDone={leave} />;
}
