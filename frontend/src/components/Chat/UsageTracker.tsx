import { useQuery } from '@tanstack/react-query';
import { DollarSign, Zap } from 'lucide-react';
import api from '@/services/api';
import { formatCost, formatTokens } from '@/lib/utils';
import { Card } from '@/components/ui/Card';

interface UsageTrackerProps {
  chatId: string;
  compact?: boolean;
}

const USD_TO_CAD = 1.36; // Current exchange rate (update periodically)

function formatCostCAD(usdCost: number): string {
  const cadCost = usdCost * USD_TO_CAD;
  return `$${cadCost.toFixed(4)} CAD`;
}

export default function UsageTracker({ chatId, compact = false }: UsageTrackerProps) {
  const { data: usage } = useQuery({
    queryKey: ['chat-usage', chatId],
    queryFn: () => api.getChatUsage(chatId),
    refetchInterval: 5000, // Refetch every 5 seconds
  });

  if (!usage) return null;

  if (compact) {
    return (
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <Zap className="h-3 w-3 text-yellow-500" />
          <span>{formatTokens(usage.summary.totalTokens)}</span>
        </div>
        
        <div className="flex items-center gap-1.5">
          <DollarSign className="h-3 w-3 text-green-500" />
          <span>{formatCostCAD(usage.summary.totalCost)}</span>
        </div>

        <span className="text-muted-foreground/60">
          • {usage.logs.length} msgs
        </span>
      </div>
    );
  }

  return (
    <Card className="p-3 bg-muted/50">
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-yellow-500" />
            <span className="text-muted-foreground">Tokens:</span>
            <span className="font-medium">
              {formatTokens(usage.summary.totalTokens)}
            </span>
          </div>
          
          <div className="flex items-center gap-2">
            <DollarSign className="h-4 w-4 text-green-500" />
            <span className="text-muted-foreground">Cost:</span>
            <span className="font-medium">
              {formatCostCAD(usage.summary.totalCost)}
            </span>
          </div>
        </div>

        <div className="text-xs text-muted-foreground">
          {usage.logs.length} messages
        </div>
      </div>
    </Card>
  );
}

