import { NfcTapResolver } from '@/components/tap/NfcTapResolver';

export default async function TapPage({
  params,
}: {
  params: Promise<{ tagType: string; tagId: string }>;
}) {
  const { tagType, tagId } = await params;
  return <NfcTapResolver tagType={tagType} tagId={tagId} />;
}
