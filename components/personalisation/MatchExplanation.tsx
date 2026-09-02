import { Sparkles } from 'lucide-react';
import type { MatchLabel } from '@/lib/recommendations';
export function MatchExplanation({label,reasons}:{label:MatchLabel;reasons:string[]}){return <div className="match-explanation"><span><Sparkles/>{label}</span>{reasons.length>0&&<p>Why this matches: {reasons.join(', ')}.</p>}</div>}
