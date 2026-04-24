import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Camera, Upload, Clock } from 'lucide-react'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress as ShadProgress } from '@/components/ui/progress'
import { Button } from '@/components/ui/button'

export default function PredictionCard({ prediction, compact = false }) {
  const { label, confidence, annotatedImage, source, createdAt, id, _id } = prediction
  const [barWidth, setBarWidth] = useState(0)
  const predId = id || _id

  useEffect(() => {
    const timer = setTimeout(() => setBarWidth(Math.round(confidence * 100)), 100)
    return () => clearTimeout(timer)
  }, [confidence])

  const confPct = Math.round(confidence * 100)
  
  let confColorClass = "text-red-500"
  let badgeVariant = "destructive"
  if (confPct >= 80) {
    confColorClass = "text-green-500"
    badgeVariant = "default"
  } else if (confPct >= 50) {
    confColorClass = "text-amber-500"
    badgeVariant = "secondary"
  }

  return (
    <Card className={`overflow-hidden ${compact ? 'p-0' : ''}`}>
      {/* Annotated image */}
      {annotatedImage && !compact && (
        <div className="relative w-full aspect-square md:aspect-[4/3] bg-muted/30 flex items-center justify-center p-4">
          <img
            src={annotatedImage}
            alt={`Detected: ${label}`}
            className="rounded-md object-contain max-h-full"
          />
        </div>
      )}

      <CardHeader className={compact ? 'p-4 pb-2' : ''}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1">Detected Sign</p>
            <h2 className="text-2xl font-bold tracking-tight">{label}</h2>
          </div>
          <Badge variant={source === 'live' ? 'outline' : 'secondary'} className="flex gap-1.5 items-center">
            {source === 'live' ? <Camera className="w-3.5 h-3.5" /> : <Upload className="w-3.5 h-3.5" />}
            <span className="capitalize">{source || 'Upload'}</span>
          </Badge>
        </div>
      </CardHeader>

      <CardContent className={compact ? 'p-4 pt-2' : ''}>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-muted-foreground">Confidence</span>
            <span className={`font-bold ${confColorClass}`}>{confPct}%</span>
          </div>
          <ShadProgress value={barWidth} className="h-2" />
        </div>
      </CardContent>

      <CardFooter className={`border-t bg-muted/10 flex items-center justify-between text-xs text-muted-foreground ${compact ? 'p-4' : 'pt-4'}`}>
        {createdAt && (
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            {new Date(createdAt).toLocaleString()}
          </div>
        )}
        {predId && !compact && (
          <Button asChild variant="outline" size="sm" className="ml-auto">
            <Link to={`/result/${predId}`}>View Details</Link>
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}
