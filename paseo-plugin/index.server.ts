import type { PluginServerContext } from "@getpaseo/plugin/server";
import { page, status, stop } from "./server/report";
import { pageRpc, statusRpc } from "./shared/report";

export default function contribute(server: PluginServerContext) {
  server.handle(statusRpc, status);
  server.handle(pageRpc, page);
  return stop;
}
