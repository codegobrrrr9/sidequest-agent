import { defineRpc } from "@getpaseo/plugin";
import { z } from "zod";

export const statusRpc = defineRpc({
  name: "report.status",
  input: z.object({ refresh: z.boolean() }),
  output: z.object({ updatedAt: z.number().nullable(), running: z.boolean(), error: z.string().nullable() }),
});

export const pageRpc = defineRpc({
  name: "report.page",
  input: z.object({}),
  output: z.object({ html: z.string() }),
});
