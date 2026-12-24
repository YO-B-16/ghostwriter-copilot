import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { VoiceManager } from "@/components/voice-manager";
import { getActiveIdentity } from "@/lib/identity/service";
import { listVoiceSamples } from "@/lib/voice/service";

export const dynamic = "force-dynamic";

export default async function VoicePage() {
  const [identity, samples] = await Promise.all([
    getActiveIdentity(),
    listVoiceSamples(),
  ]);

  return (
    <AppShell>
      <PageHeader
        title="Voice corpus"
        description="Real published posts are the only reliable source of voice. Paste them here to derive a style card and to use them as exemplars during generation."
      />
      <VoiceManager
        identityName={identity.name}
        initialSamples={samples.map((sample) => ({
          id: sample.id,
          channel: sample.channel,
          content: sample.content,
          sourceUrl: sample.sourceUrl,
        }))}
      />
    </AppShell>
  );
}
