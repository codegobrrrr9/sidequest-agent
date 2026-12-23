import type { PluginClientContext, PluginSidebarItemProps } from "@getpaseo/plugin/client";
import { SidebarRow } from "@getpaseo/plugin/client/ui";
import { CharacterScreen } from "./client/character";

function SidequestItem({ currentScreen, openScreen }: PluginSidebarItemProps) {
  return (
    <SidebarRow
      icon="Swords"
      active={currentScreen?.screenId === "character"}
      onPress={() => openScreen({ screenId: "character" })}
    />
  );
}

export default function contribute(client: PluginClientContext) {
  client.addScreen({ id: "character", title: "Sidequest", Component: CharacterScreen });
  client.addSidebarHeaderItem({ id: "sidequest", title: "Sidequest", Component: SidequestItem });
  client.addCommandCenterItem({
    id: "open-sidequest",
    title: "Open Sidequest",
    icon: "Swords",
    keywords: ["character", "quest", "habits"],
    context: "global",
    onSelect: ({ openScreen }) => openScreen({ screenId: "character" }),
  });
  return () => {};
}
