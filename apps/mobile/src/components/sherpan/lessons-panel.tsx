import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { filterLessons, lessonAge, openQuestions, type LessonFilter } from "@/lib/larare/lesson-list";
import type { Lesson } from "@/lib/larare/lessons";
import type { LarareMode } from "@/lib/larare/types";
import { useTheme } from "~/theme/theme";
import { CalendarDays, Plus, Target, Trash2 } from "../icons";
import { TextField } from "../text-field";
import { Button, Chip, Chips, Txt } from "../ui";

const FILTERS: { id: LessonFilter; label: string }[] = [
  { id: "alla", label: "Alla" },
  { id: "lektion", label: "Lektioner" },
  { id: "ovning", label: "Övningar" },
];

/** Listan över lektioner: starta ny, sök, filtrera och byt. */
export function LessonsPanel({ lessons, activeId, now, onNew, onPlan, onOpen, onDelete }: {
  lessons: Lesson[];
  activeId: string | null;
  now: number;
  onNew: (mode: LarareMode) => void;
  onPlan: () => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const { c } = useTheme();
  const [filter, setFilter] = useState<LessonFilter>("alla");
  const [search, setSearch] = useState("");
  const shown = filterLessons(lessons, filter, search);
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Button label="Ny lektion" icon={Plus} onPress={() => onNew("lektion")} />
      <Button label="Ny övning" icon={Target} onPress={() => onNew("ovning")} />
      <Button label="Min plan" icon={CalendarDays} onPress={onPlan} />
      {lessons.length > 0 ? (
        <>
          <TextField label="Sök" value={search} onChangeText={setSearch} returnKeyType="search" autoCorrect={false} />
          <Chips label="Visa">
            {FILTERS.map((f) => (
              <Chip key={f.id} label={f.label} selected={filter === f.id} onPress={() => setFilter(f.id)} />
            ))}
          </Chips>
        </>
      ) : null}
      {shown.length === 0 ? (
        <Txt variant="small" tone="inkMuted">
          {lessons.length === 0 ? "Dina lektioner sparas här, på den här telefonen." : "Inget hittades."}
        </Txt>
      ) : null}
      {shown.map((l) => (
        <View key={l.id} style={{ flexDirection: "row", alignItems: "center", borderRadius: 14, backgroundColor: l.id === activeId ? c.accentSoft : c.card }}>
          <Pressable role="button" aria-selected={l.id === activeId} onPress={() => onOpen(l.id)} style={{ flex: 1, minHeight: 56, justifyContent: "center", paddingHorizontal: 14 }}>
            <Txt variant="bold" numberOfLines={1}>
              {l.title}
            </Txt>
            <Txt variant="small" tone="inkMuted" numberOfLines={1}>
              {openQuestions(l).length > 0 ? "Väntar på ditt svar · " : ""}
              {lessonAge(l.updatedAt, now)}
            </Txt>
          </Pressable>
          <Pressable role="button" aria-label={`Ta bort ${l.title}`} onPress={() => onDelete(l.id)} style={{ width: 48, height: 48, alignItems: "center", justifyContent: "center" }}>
            <Trash2 size={18} color={c.inkMuted} />
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}
