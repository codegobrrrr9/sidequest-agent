import { type PluginScreenProps, useRpc } from "@getpaseo/plugin/client";
import { copyText, HtmlFrame, useToast } from "@getpaseo/plugin/client/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { pageRpc, statusRpc } from "../shared/report";

function ago(at: number) {
  const minutes = Math.floor((Date.now() - at) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours} h ago` : `${Math.floor(hours / 24)} d ago`;
}

export function CharacterScreen({ theme, layout }: PluginScreenProps) {
  const getStatus = useRpc(statusRpc);
  const getPage = useRpc(pageRpc);
  const queries = useQueryClient();
  const toast = useToast();
  const status = useQuery({
    queryKey: ["sidequest", "status"],
    queryFn: () => getStatus({ refresh: false }),
    refetchInterval: (query) => (query.state.data?.running ? 2000 : 15_000), // also picks up reports made by /sidequest,
  });
  const refresh = useMutation({
    mutationFn: () => getStatus({ refresh: true }),
    onSuccess: (data) => queries.setQueryData(["sidequest", "status"], data),
  });
  const updatedAt = status.data?.updatedAt ?? null;
  const page = useQuery({
    queryKey: ["sidequest", "page", updatedAt],
    queryFn: () => getPage({}),
    enabled: updatedAt !== null,
    placeholderData: (previous) => previous, // keep the character on screen while a new report loads
  });

  const running = status.data?.running ?? false;
  const problem = status.data?.error ?? (status.error ?? refresh.error ?? page.error)?.message ?? null;
  const html = page.data?.html;
  const styles = useMemo(() => {
    const size = theme.fontSize?.sm ?? 13;
    return {
      screen: { flex: 1, backgroundColor: theme.colors.surface0 },
      bar: {
        flexDirection: "row" as const,
        alignItems: "center" as const,
        gap: 12,
        paddingHorizontal: layout.compact ? 16 : 24,
        paddingVertical: 8,
      },
      note: { flex: 1, color: theme.colors.foregroundMuted, fontSize: size },
      button: { minHeight: 44, justifyContent: "center" as const, paddingHorizontal: 12 },
      label: { color: theme.colors.foreground, fontSize: size },
      middle: { flex: 1, alignItems: "center" as const, justifyContent: "center" as const, gap: 16, padding: 24 },
      text: { color: theme.colors.foreground, fontSize: theme.fontSize?.base ?? 15, textAlign: "center" as const },
    };
  }, [theme, layout.compact]);

  async function onMessage(message: unknown) {
    const copy = (message as { sidequestCopy?: unknown } | null)?.sidequestCopy;
    if (typeof copy !== "string") return;
    try {
      await copyText(copy);
      toast.show("Rule copied", { variant: "success" });
    } catch {
      toast.error("Could not copy. Select the rule's text instead.");
    }
  }

  const note = problem
    ? problem
    : running
      ? "Reading your logs. This can take a minute or two."
      : updatedAt
        ? `Updated ${ago(updatedAt)}`
        : "";
  return (
    <View style={styles.screen}>
      <View style={styles.bar}>
        <Text style={styles.note}>{html ? note : ""}</Text>
        <Pressable
          accessibilityRole="button"
          disabled={running}
          onPress={() => refresh.mutate()}
          style={[styles.button, { opacity: running ? 0.5 : 1 }]}
        >
          <Text style={styles.label}>{running ? "Refreshing" : "Refresh"}</Text>
        </Pressable>
      </View>
      {html ? (
        <HtmlFrame html={html} fill onMessage={onMessage} />
      ) : (
        <View style={styles.middle}>
          {problem ? null : <ActivityIndicator color={theme.colors.foreground} />}
          <Text style={styles.text}>{note || "Waking your character up"}</Text>
        </View>
      )}
    </View>
  );
}
