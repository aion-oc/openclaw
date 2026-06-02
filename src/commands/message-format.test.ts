import { describe, expect, it } from "vitest";
import type { ChannelId } from "../channels/plugins/types.public.js";
import type { MessageActionRunResult } from "../infra/outbound/message-action-runner.js";
import { formatMessageCliText } from "./message-format.js";

function gatewayDrySend(channel: ChannelId): MessageActionRunResult {
  // Shape a core gateway-delivery send result as the runner returns it for a
  // dry-run: delivery never happened, but handledBy stays "core".
  return {
    kind: "send",
    channel,
    action: "send",
    to: `${channel}:+39000`,
    handledBy: "core",
    payload: { channel, to: `${channel}:+39000`, via: "gateway", dryRun: true },
    sendResult: {
      channel,
      to: `${channel}:+39000`,
      via: "gateway",
      mediaUrl: null,
      dryRun: true,
    },
    dryRun: true,
  };
}

describe("formatMessageCliText dry-run", () => {
  it("renders a dry-run line for core gateway sends instead of a false Sent summary", () => {
    const lines = formatMessageCliText(gatewayDrySend("whatsapp"));
    const text = lines.join("\n");
    expect(text).toContain("[dry-run] would run send via whatsapp");
    expect(text).not.toContain("Sent via");
    expect(text).not.toContain("Message ID");
  });

  it("renders a dry-run line for core direct sends", () => {
    const result: MessageActionRunResult = {
      kind: "send",
      channel: "telegram",
      action: "send",
      to: "telegram:123",
      handledBy: "core",
      payload: { channel: "telegram", to: "telegram:123", via: "direct", dryRun: true },
      sendResult: {
        channel: "telegram",
        to: "telegram:123",
        via: "direct",
        mediaUrl: null,
        dryRun: true,
      },
      dryRun: true,
    };
    const text = formatMessageCliText(result).join("\n");
    expect(text).toContain("[dry-run] would run send via telegram");
    expect(text).not.toContain("Sent via");
  });

  it("still reports a real gateway send as Sent", () => {
    const result: MessageActionRunResult = {
      kind: "send",
      channel: "whatsapp",
      action: "send",
      to: "whatsapp:+39000",
      handledBy: "core",
      payload: {},
      sendResult: {
        channel: "whatsapp",
        to: "whatsapp:+39000",
        via: "gateway",
        mediaUrl: null,
        result: { messageId: "wamid.real" },
      },
      dryRun: false,
    };
    const text = formatMessageCliText(result).join("\n");
    expect(text).toContain("Sent via gateway");
    expect(text).toContain("wamid.real");
    expect(text).not.toContain("[dry-run]");
  });
});
