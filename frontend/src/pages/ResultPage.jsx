import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { historyAPI } from '../services/api'
import PredictionCard from '../components/PredictionCard'
import { ArrowLeft, Search, AlertTriangle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

export default function ResultPage() {
  const { id } = useParams()
  const [prediction, setPrediction] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    historyAPI.getPrediction(id)
      .then(data => {
        // Map DB schema keys to PredictionCard keys
        setPrediction({
          ...data,
          label: data.detectedLabel,
          confidence: data.confidence,
        })
      })
      .catch(() => setError('Prediction not found or you are not authorized.'))
      .finally(() => setLoading(false))
  }, [id])

  return (
    <main className="min-h-screen py-12 px-4 md:px-6">
      <div className="container mx-auto max-w-2xl space-y-6">
        <div>
          <Button asChild variant="ghost" size="sm" className="mb-4 text-muted-foreground hover:text-foreground">
            <Link to="/history">
              <ArrowLeft className="w-4 h-4 mr-2" /> Back to History
            </Link>
          </Button>
          <h1 className="text-3xl font-bold flex items-center gap-2 tracking-tight">
            <Search className="w-8 h-8 text-primary" /> Detection Result
          </h1>
        </div>

        {loading && (
          <Card className="min-h-[400px] flex flex-col items-center justify-center border-dashed bg-muted/10">
            <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
            <p className="text-muted-foreground font-medium">Loading prediction data...</p>
          </Card>
        )}

        {error && (
          <Card className="bg-destructive/5 border-destructive/20 text-destructive py-12">
            <CardContent className="flex flex-col items-center text-center p-0 space-y-3">
              <AlertTriangle className="w-12 h-12 mb-2" />
              <p className="text-lg font-medium">{error}</p>
            </CardContent>
          </Card>
        )}

        {prediction && <PredictionCard prediction={prediction} />}
      </div>
    </main>
  )
}
