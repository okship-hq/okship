import { HomeClient } from '@/components/HomeClient';
import { LLMS_TXT, SKILL_MARKDOWN } from '@/lib/content';

export default function HomePage() {
  const agentMarkdown = `${LLMS_TXT}\n---\n\n${SKILL_MARKDOWN}`;
  return <HomeClient agentMarkdown={agentMarkdown} />;
}
